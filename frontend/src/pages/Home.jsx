
import Navbar from "../components/Navbar";

const destinations = [
  {
    name: "Jaipur",
    country: "India",
    description: "Royal palaces and colourful streets",
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800"
  },
  {
    name: "Bali",
    country: "Indonesia",
    description: "Tropical escapes and peaceful nature",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800"
  },
  {
    name: "Santorini",
    country: "Greece",
    description: "Beautiful views and coastal charm",
    image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=800"
  }
];

function Home({ onStart, onExplore }) {
  return (
    <>
      <div className="home-page" id="home">

        <Navbar onHome={() => {}} />

        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-content">

            <span className="eyebrow">
              ✨ YOUR NEXT ADVENTURE STARTS HERE
            </span>

            <h1>
              Travel more.
              <br />
              <span>Worry less.</span>
              <br />
              Dream endlessly.
            </h1>

            <p>
              Every journey has a story. Let Roamly help you
              create yours with personalized AI-powered travel
              plans designed around your interests, budget and
              travel style.
            </p>

            <div className="hero-actions">
              <button className="primary-btn" onClick={onStart}>
                Plan My Getaway <span>✈</span>
              </button>

              <button className="secondary-btn" onClick={onExplore}>
                Discover Destinations ✦
              </button>
            </div>

            <div className="hero-note">
              <span>💜</span>
              Thoughtful plans. Meaningful journeys.
            </div>

          </div>

          <div className="hero-visual">
            <img
              className="hero-image"
              src="https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1200"
              alt="Beautiful pink city architecture of Jaipur"
            />

            <div className="floating-card">
              <span>✦ YOUR JOURNEY, YOUR WAY</span>
              <strong>Made just for you.</strong>
              <p>Personalized travel experiences with AI.</p>
            </div>

            <div className="hero-decoration">✧</div>
          </div>
        </section>

        {/* INTRODUCTION */}
        <section className="intro-section">
          <span className="eyebrow">A LITTLE ABOUT ROAMLY</span>

          <h2>
            Less planning.
            <span> More exploring.</span>
          </h2>

          <p>
            From choosing your destination to discovering what
            to do each day, Roamly makes planning your next
            getaway simple, personal and exciting.
          </p>
        </section>

        {/* FEATURES */}
        <section className="features" id="features">

          <div className="section-heading">
            <span className="eyebrow">THE ROAMLY EXPERIENCE</span>
            <h2 className="section-title">
              Travel planning, <span>made personal.</span>
            </h2>
            <p className="section-subtitle">
              Everything you need to turn your travel dreams into plans.
            </p>
          </div>

          <div className="feature-grid">

            <div className="feature-card">
              <div className="feature-icon">✨</div>
              <h3>AI-Powered Plans</h3>
              <p>
                Get personalized day-by-day itineraries created
                around your destination, interests and travel preferences.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">💜</div>
              <h3>Budget Friendly</h3>
              <p>
                Discover experiences that match your budget
                and make every part of your journey count.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">♡</div>
              <h3>Your Saved Journeys</h3>
              <p>
                Save your favourite itineraries and revisit
                your travel plans whenever you want.
              </p>
            </div>

          </div>
        </section>

        {/* AI DESTINATION DISCOVERY */}
        <section className="ai-discovery-section">
          <div className="ai-discovery-content">
            <span className="eyebrow">
              ✦ YOUR NEXT ADVENTURE, DISCOVERED BY AI
            </span>

            <h2>
              Not sure where to go?
              <span> Let's find your place.</span>
            </h2>

            <p>
              Tell Roamly about your interests, budget and travel
              preferences. Our AI will discover five destinations
              that match your idea of a perfect getaway.
            </p>

            <div className="discovery-highlights">
              <span>♡ Personalized suggestions</span>
              <span>✧ Budget-conscious discovery</span>
              <span>✈ Five destination matches</span>
            </div>

            <button
              className="secondary-btn"
              onClick={onExplore}
            >
              Explore Destinations ✦
            </button>
          </div>

          <div className="ai-discovery-art">
            <div className="discovery-decoration">✧</div>

            <div className="discovery-icon">
              🌍
            </div>

            <span className="discovery-caption">
              Your interests. Your budget. Your next journey.
            </span>
          </div>
        </section>

        {/* DESTINATIONS */}
        <section className="destinations-section">

          <div className="section-heading">
            <span className="eyebrow">A LITTLE TRAVEL INSPIRATION</span>
            <h2 className="section-title">
              Places worth <span>dreaming about.</span>
            </h2>
            <p className="section-subtitle">
              A few beautiful places to spark your next adventure.
            </p>
          </div>

          <div className="destination-grid">
            {destinations.map((place) => (
              <article className="destination-card" key={place.name}>
                <img
                  src={place.image}
                  alt={`${place.name}, ${place.country}`}
                  loading="lazy"
                />

                <div className="destination-overlay">
                  <span>{place.country}</span>
                  <h3>{place.name}</h3>
                  <p>{place.description}</p>
                </div>
              </article>
            ))}
          </div>

        </section>

        {/* CALL TO ACTION */}
        <section className="cta-section">
          <span className="eyebrow">YOUR NEXT CHAPTER AWAITS</span>

          <h2>
            Somewhere beautiful
            <br />
            is waiting for you. <span>♡</span>
          </h2>

          <p>
            Tell us where you want to go.
            We'll help you plan the journey.
          </p>

          <div className="hero-actions">
            <button className="primary-btn" onClick={onStart}>
              Start Planning ✈
            </button>

            <button className="secondary-btn" onClick={onExplore}>
              Discover Destinations ✦
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="footer">
          <h2>Roamly <span>✦</span></h2>
          <p>Explore more. Plan smarter. Travel better.</p>
          <span className="footer-bottom">
            Made with 💜 for curious travellers.
          </span>
        </footer>

      </div>
    </>
  );
}

export default Home;
