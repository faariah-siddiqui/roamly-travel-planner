
import { useEffect, useState } from "react";
import axios from "axios";

function Profile({ onBack, onPlan, onViewSavedTrips, onLogout }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const email = localStorage.getItem("roamly_email") || "Email unavailable";

  const fetchTrips = async () => {
    const token = localStorage.getItem("roamly_token");

    if (!token) {
      setError("Please log in again to view your dashboard.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/saved-trips/`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setTrips(response.data.trips || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load your travel statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const uniqueDestinations = [
    ...new Set(
      trips.map((trip) =>
        (trip.destination || "").trim().toLowerCase()
      ).filter(Boolean)
    )
  ];

  const recentTrips = [...trips]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 3);

  const getInitial = () => {
    if (email === "Email unavailable") return "T";
    return email.charAt(0).toUpperCase();
  };

  return (
    <div className="profile-page">

      {/* TOP NAVIGATION */}
      <header className="profile-navbar">
        <div className="profile-logo">
          ✈ Roamly
        </div>

        <div className="profile-nav-actions">
          <button onClick={onBack}>
            Home
          </button>

          <button onClick={onViewSavedTrips}>
            Saved Trips
          </button>

          <button
            className="profile-logout"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="profile-container">

        {/* WELCOME SECTION */}
        <section className="profile-welcome">
          <div className="profile-welcome-text">
            <span className="eyebrow">
              ✦ YOUR PERSONAL TRAVEL SPACE
            </span>

            <h1>
              My Dashboard<span>.</span>
            </h1>

            <p>
              Welcome back, {email.split("@")[0]}!
              Your next adventure is waiting for you.
            </p>

            <button
              className="primary-btn"
              onClick={onPlan}
            >
              ✨ Plan a New Trip
            </button>
          </div>

          <div className="profile-welcome-decoration">
            <span>✈</span>
            <p>
              Explore more.
              <br />
              Dream further.
            </p>
          </div>
        </section>

        {/* PROFILE INFORMATION */}
        <section className="profile-account-card">
          <div className="profile-avatar">
            {getInitial()}
          </div>

          <div className="profile-account-info">
            <span>MY ACCOUNT</span>
            <h2>{email.split("@")[0]}</h2>
            <p>{email}</p>
          </div>

          <div className="profile-account-status">
            <span>✦</span>
            Registered Traveller
          </div>
        </section>

        {/* TRAVEL STATISTICS */}
        <section className="profile-stats-section">
          <div className="profile-section-heading">
            <h2>Your Travel Overview</h2>
            <p>A little look at your travel journey so far.</p>
          </div>

          {loading ? (
            <div className="profile-loading">
              Gathering your travel statistics...
            </div>
          ) : (
            <div className="profile-stats-grid">

              <div className="profile-stat-card">
                <span className="profile-stat-icon">✈</span>
                <h3>{trips.length}</h3>
                <p>Saved Trips</p>
              </div>

              <div className="profile-stat-card">
                <span className="profile-stat-icon">📍</span>
                <h3>{uniqueDestinations.length}</h3>
                <p>Unique Destinations</p>
              </div>

              <div className="profile-stat-card">
                <span className="profile-stat-icon">🗓</span>
                <h3>
                  {trips.reduce(
                    (total, trip) =>
                      total +
                      (trip.trip_details?.itinerary?.length || 0),
                    0
                  )}
                </h3>
                <p>Planned Travel Days</p>
              </div>

            </div>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}
        </section>

        {/* RECENT TRIPS */}
        <section className="profile-recent-section">
          <div className="profile-section-heading">
            <div>
              <h2>Recently Planned Journeys ♡</h2>
              <p>Your latest travel adventures.</p>
            </div>

            <button
              className="profile-view-all"
              onClick={onViewSavedTrips}
            >
              View All →
            </button>
          </div>

          {loading ? (
            <div className="profile-loading">
              Loading your journeys...
            </div>
          ) : !error && recentTrips.length === 0 ? (
            <div className="profile-empty">
              <span>♡</span>
              <h3>Your travel story starts here!</h3>
              <p>
                You haven't saved any trips yet.
                Start planning your first adventure.
              </p>

              <button
                className="primary-btn"
                onClick={onPlan}
              >
                Plan My First Trip ✨
              </button>
            </div>
          ) : !error ? (
            <div className="profile-recent-grid">
              {recentTrips.map((trip) => (
                <article
                  className="profile-recent-card"
                  key={trip.id}
                >
                  <div className="profile-recent-icon">
                    📍
                  </div>

                  <div>
                    <h3>{trip.destination}</h3>

                    <p>
                      {trip.trip_details?.country ||
                        "Destination"}
                    </p>

                    <span>
                      {trip.created_at
                        ? new Date(
                            trip.created_at
                          ).toLocaleDateString()
                        : "Date unavailable"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </section>

        {/* QUICK ACTIONS */}
        <section className="profile-quick-section">
          <div className="profile-section-heading">
            <h2>Quick Access</h2>
            <p>Everything you need for your next adventure.</p>
          </div>

          <div className="profile-quick-grid">

            <button onClick={onPlan}>
              <span>✈</span>
              <strong>Plan a Trip</strong>
              <small>Create a new itinerary</small>
            </button>

            <button onClick={onViewSavedTrips}>
              <span>♡</span>
              <strong>Saved Trips</strong>
              <small>Explore your saved journeys</small>
            </button>

          </div>
        </section>

      </main>

      <footer className="footer">
        <strong>Roamly ✦</strong>
        <p>
          Explore more. Plan smarter. Travel better. Made with 💜
        </p>
      </footer>

    </div>
  );
}

export default Profile;
