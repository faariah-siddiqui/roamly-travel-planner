
import Navbar from "../components/Navbar";

function Home({ onStart }) {
  return (
    <>
      <div id="home">
        <Navbar onHome={() => {}} />

        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              ✨ YOUR JOURNEY, YOUR WAY
            </span>

            <h1>
              Every journey
              <br />
              begins with a <span>dream.</span>
            </h1>

            <p>
              Discover meaningful experiences with a travel itinerary
              crafted around your interests, budget and travel style.
              Let AI take care of the planning while you enjoy the journey.
            </p>

            <button className="primary-btn" onClick={onStart}>
              Plan My Getaway ✈
            </button>
          </div>

          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1000"
            alt="Beautiful Jaipur architecture"
          />
        </section>
      </div>

      <section className="features" id="features">
        <h2 className="section-title">
          Travel planning, made personal.
        </h2>

        <p className="section-subtitle">
          Everything you need for a memorable getaway.
        </p>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">✨</div>
            <h3>AI-Powered Plans</h3>
            <p>
              Get a personalized day-by-day itinerary based on your
              preferences and interests.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💜</div>
            <h3>Budget Friendly</h3>
            <p>
              Explore experiences that match your spending preferences
              without unnecessary expenses.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">❤️</div>
            <h3>Made for You</h3>
            <p>
              Your interests, pace and travel style shape every
              recommendation.
            </p>
          </div>
        </div>
      </section>

      <footer className="footer">
        📍 Roamly — Explore more. Plan smarter. Travel better.
      </footer>
    </>
  );
}

export default Home;
