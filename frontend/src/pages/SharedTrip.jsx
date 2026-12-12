
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

const API = `${import.meta.env.VITE_API_URL}/api/saved-trips/shared`;

function SharedTrip() {
  const { shareToken } = useParams();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchSharedTrip = async () => {
      try {
        const response = await axios.get(`${API}/${shareToken}`);
        setTrip(response.data.trip || response.data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "This shared trip could not be found."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSharedTrip();
  }, [shareToken]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
      alert("Please copy the link from your browser address bar.");
    }
  };

  const details = trip?.trip_details || {};

  const days =
    details.itinerary ||
    details.days ||
    details.daily_itinerary ||
    [];

  const getText = (item) => {
    if (typeof item === "string") return item;

    if (typeof item === "object" && item !== null) {
      return (
        item.activity ||
        item.description ||
        item.name ||
        item.title ||
        JSON.stringify(item)
      );
    }

    return String(item);
  };

  const sectionStyle = {
    background: "#ffffff",
    borderRadius: "18px",
    padding: "22px",
    marginBottom: "18px",
    boxShadow: "0 4px 18px rgba(90, 70, 130, 0.07)",
  };

  if (loading) {
    return (
      <div style={styles.center}>
        <h2>Loading your shared trip...</h2>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div style={styles.center}>
        <h2>Trip unavailable</h2>
        <p>{error || "This trip does not exist."}</p>
        <Link to="/" style={styles.linkButton}>
          Go to Roamly
        </Link>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <Link to="/" style={styles.logo}>
          Roamly
        </Link>
        <span style={styles.tagline}>Your Personal Travel Companion</span>
      </header>

      <main style={styles.container}>
        <div style={styles.hero}>
          <p style={styles.eyebrow}>SHARED TRAVEL PLAN</p>

          <h1>{trip.destination || details.destination || "Your Trip"}</h1>

          <p style={styles.subtitle}>
            Explore this travel plan shared with you.
          </p>

          <button onClick={copyLink} style={styles.shareButton}>
            {copied ? "Link Copied!" : "↗ Copy Share Link"}
          </button>
        </div>

        <section style={sectionStyle}>
          <h2 style={styles.heading}>Trip Overview</h2>

          <div style={styles.stats}>
            <div style={styles.stat}>
              <strong>{details.duration || details.days_count || days.length || "—"}</strong>
              <span>Duration / Days</span>
            </div>

            <div style={styles.stat}>
              <strong>{details.travelers || details.travellers || "—"}</strong>
              <span>Travellers</span>
            </div>

            <div style={styles.stat}>
              <strong>{details.budget || "—"}</strong>
              <span>Budget</span>
            </div>
          </div>

          {details.overview && (
            <p style={styles.paragraph}>{details.overview}</p>
          )}

          {details.country && (
            <p style={styles.paragraph}>
              <strong>Country:</strong> {details.country}
            </p>
          )}

          {details.estimated_budget && (
            <p style={styles.paragraph}>
              <strong>Estimated Budget:</strong> {details.estimated_budget}
            </p>
          )}
        </section>

        {days.length > 0 && (
          <section style={sectionStyle}>
            <h2 style={styles.heading}>Day-by-Day Itinerary</h2>

            {days.map((day, index) => {
              const activities =
                day.activities ||
                day.places ||
                day.schedule ||
                [];

              return (
                <div key={index} style={styles.dayCard}>
                  <h3 style={styles.dayHeading}>
                    {day.day || day.title || `Day ${index + 1}`}
                  </h3>

                  {day.date && (
                    <p style={styles.muted}>{day.date}</p>
                  )}

                  {day.description && (
                    <p style={styles.paragraph}>{day.description}</p>
                  )}

                  {activities.length > 0 ? (
                    <ul style={styles.list}>
                      {activities.map((activity, i) => (
                        <li key={i}>{getText(activity)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p style={styles.muted}>No activities listed.</p>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {details.food_suggestions && (
          <section style={sectionStyle}>
            <h2 style={styles.heading}>Food Suggestions</h2>
            {Array.isArray(details.food_suggestions) ? (
              <ul style={styles.list}>
                {details.food_suggestions.map((food, i) => (
                  <li key={i}>{getText(food)}</li>
                ))}
              </ul>
            ) : (
              <p style={styles.paragraph}>
                {getText(details.food_suggestions)}
              </p>
            )}
          </section>
        )}

        {details.accommodation && (
          <section style={sectionStyle}>
            <h2 style={styles.heading}>Accommodation</h2>
            <p style={styles.paragraph}>
              {getText(details.accommodation)}
            </p>
          </section>
        )}

        {details.travel_tips && (
          <section style={sectionStyle}>
            <h2 style={styles.heading}>Travel Tips</h2>
            {Array.isArray(details.travel_tips) ? (
              <ul style={styles.list}>
                {details.travel_tips.map((tip, i) => (
                  <li key={i}>{getText(tip)}</li>
                ))}
              </ul>
            ) : (
              <p style={styles.paragraph}>{getText(details.travel_tips)}</p>
            )}
          </section>
        )}

        {details.cost_saving_tips && (
          <section style={sectionStyle}>
            <h2 style={styles.heading}>Money-Saving Tips</h2>
            {Array.isArray(details.cost_saving_tips) ? (
              <ul style={styles.list}>
                {details.cost_saving_tips.map((tip, i) => (
                  <li key={i}>{getText(tip)}</li>
                ))}
              </ul>
            ) : (
              <p style={styles.paragraph}>
                {getText(details.cost_saving_tips)}
              </p>
            )}
          </section>
        )}

        <footer style={styles.footer}>
          <h2>Plan your next adventure with Roamly!</h2>
          <Link to="/" style={styles.linkButton}>
            Explore Roamly
          </Link>
        </footer>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#faf9ff",
    color: "#29243a",
    fontFamily: "DM Sans, sans-serif",
    paddingBottom: "40px",
  },
  header: {
    padding: "20px 7%",
    background: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    boxShadow: "0 2px 12px rgba(80, 60, 120, 0.06)",
  },
  logo: {
    color: "#8066bd",
    fontSize: "25px",
    fontWeight: "800",
    textDecoration: "none",
  },
  tagline: {
    color: "#817990",
    fontSize: "13px",
  },
  container: {
    maxWidth: "900px",
    margin: "35px auto",
    padding: "0 18px",
  },
  hero: {
    background: "linear-gradient(135deg, #e6e6fa, #f1eaff)",
    borderRadius: "22px",
    padding: "38px 28px",
    textAlign: "center",
    marginBottom: "22px",
  },
  eyebrow: {
    color: "#8066bd",
    fontSize: "12px",
    fontWeight: "800",
    letterSpacing: "2px",
  },
  subtitle: {
    color: "#655b78",
  },
  heading: {
    color: "#8066bd",
    marginTop: 0,
  },
  stats: {
    display: "flex",
    flexWrap: "wrap",
    gap: "15px",
    margin: "20px 0",
  },
  stat: {
    flex: "1 1 130px",
    background: "#f4f0ff",
    borderRadius: "13px",
    padding: "17px",
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  dayCard: {
    background: "#faf9ff",
    borderRadius: "14px",
    padding: "18px",
    marginTop: "15px",
  },
  dayHeading: {
    color: "#65509a",
  },
  list: {
    lineHeight: "1.9",
    paddingLeft: "22px",
  },
  paragraph: {
    lineHeight: "1.8",
  },
  muted: {
    color: "#817990",
  },
  shareButton: {
    background: "#8066bd",
    color: "white",
    border: "none",
    padding: "12px 22px",
    borderRadius: "25px",
    cursor: "pointer",
    marginTop: "15px",
    fontWeight: "600",
  },
  linkButton: {
    display: "inline-block",
    background: "#8066bd",
    color: "white",
    padding: "12px 22px",
    borderRadius: "25px",
    textDecoration: "none",
    marginTop: "12px",
  },
  footer: {
    textAlign: "center",
    padding: "30px 15px",
  },
  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    background: "#faf9ff",
    color: "#29243a",
    textAlign: "center",
    padding: "20px",
  },
};

export default SharedTrip;
