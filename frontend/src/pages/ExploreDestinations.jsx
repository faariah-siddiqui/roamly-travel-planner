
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
  "Photography",
  "Beaches",
  "Mountains",
  "Wildlife",
  "Relaxation"
];

function ExploreDestinations({
  onBack,
  onPlanTrip,
  onPlan,
  onFeatures,
  onLogout,
  onViewProfile
}) {
  const [form, setForm] = useState({
    days: 5,
    travelers: 2,
    budget: "Modest",
    max_budget: "",
    interests: ["Nature", "Adventure", "Photography"],
    notes: ""
  });

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const toggleInterest = (interest) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest]
    }));
  };

  const generateRecommendations = async (e) => {
    e.preventDefault();

    if (form.interests.length === 0) {
      setError("Please select at least one travel interest.");
      return;
    }

    setLoading(true);
    setError("");
    setRecommendations([]);

    try {
      const token = localStorage.getItem("token");

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/itinerary/recommend-destinations`,
        {
          days: Number(form.days),
          travelers: Number(form.travelers),
          budget: form.budget,
          interests: form.interests,
          max_budget: form.max_budget
            ? Number(form.max_budget)
            : null,
          notes: form.notes
        },
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {}
        }
      );

      setRecommendations(response.data.recommendations || []);
    } catch (err) {
      console.error("Destination recommendation error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to generate recommendations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlanTrip = (destination) => {
    if (onPlanTrip) {
      onPlanTrip(destination);
    }
  };

  return (
    <div className="explore-page">
      <Navbar
        onHome={onBack}
        onFeatures={onFeatures}
        onPlan={onPlan}
        isLoggedIn={true}
        onProfile={onViewProfile}
        onLogout={onLogout}
      />

      <div className="explore-container">

        <button
          className="explore-back-button"
          onClick={onBack}
        >
          ← Back
        </button>

        <header className="explore-header">
          <span className="explore-eyebrow">
            ✦ YOUR NEXT ADVENTURE BEGINS HERE
          </span>

          <h1>
            Find Your <span>Perfect Destination</span>
          </h1>

          <p>
            Tell us what you love, and let Roamly's AI discover
            destinations that match your travel style.
          </p>
        </header>

        <form
          className="explore-form"
          onSubmit={generateRecommendations}
        >
          <div className="explore-section-heading">
            <span>01</span>
            <div>
              <h2>Your Travel Preferences</h2>
              <p>Let's understand what your ideal getaway looks like.</p>
            </div>
          </div>

          <div className="explore-input-grid">

            <div className="explore-field">
              <label>Trip Duration</label>
              <div className="explore-input-with-unit">
                <input
                  type="number"
                  name="days"
                  min="1"
                  max="30"
                  value={form.days}
                  onChange={handleChange}
                  required
                />
                <span>Days</span>
              </div>
            </div>

            <div className="explore-field">
              <label>Number of Travelers</label>
              <div className="explore-input-with-unit">
                <input
                  type="number"
                  name="travelers"
                  min="1"
                  max="20"
                  value={form.travelers}
                  onChange={handleChange}
                  required
                />
                <span>People</span>
              </div>
            </div>

            <div className="explore-field">
              <label>Preferred Budget</label>
              <select
                name="budget"
                value={form.budget}
                onChange={handleChange}
              >
                <option value="Budget">Budget</option>
                <option value="Modest">Modest</option>
                <option value="Comfortable">Comfortable</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>

            <div className="explore-field">
              <label>Maximum Budget (Optional)</label>
              <input
                type="number"
                name="max_budget"
                min="1"
                placeholder="Enter your budget"
                value={form.max_budget}
                onChange={handleChange}
              />
            </div>

          </div>

          <div className="explore-interest-section">
            <label>What are you interested in?</label>
            <p>Select all that describe your ideal trip.</p>

            <div className="explore-interest-chips">
              {interestsList.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  className={
                    form.interests.includes(interest)
                      ? "explore-chip active"
                      : "explore-chip"
                  }
                  onClick={() => toggleInterest(interest)}
                >
                  {form.interests.includes(interest) ? "✓ " : "+ "}
                  {interest}
                </button>
              ))}
            </div>
          </div>

          <div className="explore-field explore-notes">
            <label>Anything else we should know?</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="E.g. peaceful places, scenic views, family-friendly activities..."
              rows="3"
              maxLength="1000"
            />
          </div>

          {error && (
            <div className="explore-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="explore-generate-button"
            disabled={loading}
          >
            {loading
              ? "✦ Discovering destinations..."
              : "✦ Discover My Destinations"}
          </button>
        </form>

        {loading && (
          <div className="explore-loading">
            <div className="explore-spinner"></div>
            <h3>Finding places you'll love...</h3>
            <p>Roamly is matching your preferences with destinations.</p>
          </div>
        )}

        {recommendations.length > 0 && (
          <section className="explore-results">

            <div className="explore-results-heading">
              <span className="explore-eyebrow">
                ✦ HANDPICKED BY AI
              </span>

              <h2>Your Destinations Await</h2>

              <p>
                Five destinations selected around your travel preferences.
              </p>
            </div>

            <div className="explore-results-grid">
              {recommendations.map((place, index) => (
                <article
                  className="explore-destination-card"
                  key={`${place.destination}-${place.country}`}
                >
                  <div className="explore-card-number">
                    0{index + 1}
                  </div>

                  <div className="explore-card-content">
                    <span className="explore-country">
                      {place.country}
                    </span>

                    <h3>{place.destination}</h3>

                    <p className="explore-description">
                      {place.description}
                    </p>

                    <div className="explore-match">
                      <strong>♡ Why you'll love it</strong>
                      <p>{place.match_reason}</p>
                    </div>

                    <div className="explore-budget">
                      <div>
                        <span>Estimated trip budget</span>
                        <strong>{place.estimated_budget}</strong>
                      </div>

                      <div>
                        <span>Suggested duration</span>
                        <strong>{place.suggested_duration} days</strong>
                      </div>
                    </div>

                    <div className="explore-activities">
                      <strong>Things to experience</strong>

                      <ul>
                        {place.activities?.map((activity, i) => (
                          <li key={i}>{activity}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      className="explore-plan-button"
                      onClick={() => handlePlanTrip(place)}
                    >
                      Plan This Trip →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer className="explore-footer">
          Made with ♡ by Roamly
        </footer>

      </div>
    </div>
  );
}

export default ExploreDestinations;
