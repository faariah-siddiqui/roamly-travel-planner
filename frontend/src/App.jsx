
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate
} from "react-router-dom";

import Home from "./pages/Home";
import Planner from "./pages/Planner";
import Auth from "./pages/Auth";
import SavedTrips from "./pages/SavedTrips";
import TripDetails from "./pages/TripDetails";
import SharedTrip from "./pages/SharedTrip";
import Profile from "./pages/Profile";
import PackingChecklist from "./pages/PackingChecklist";
import SavedPackingLists from "./pages/SavedPackingLists";
import ExploreDestinations from "./pages/ExploreDestinations";

import "./index.css";

function AppContent() {
  const navigate = useNavigate();

  const [page, setPage] = useState("home");

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("roamly_token")
  );

  const [selectedDestination, setSelectedDestination] = useState(null);
  const [pageAfterLogin, setPageAfterLogin] = useState("planner");
  const [scrollTarget, setScrollTarget] = useState("");

  // Detect successful Supabase email verification
  useEffect(() => {
    const hashParams = new URLSearchParams(
      window.location.hash.substring(1)
    );

    const verificationType = hashParams.get("type");
    const accessToken = hashParams.get("access_token");

    if (verificationType === "signup" && accessToken) {
      setPage("emailVerified");

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, []);

  // Scroll to a section on the home page
  useEffect(() => {
    if (page === "home" && scrollTarget) {
      const section = document.getElementById(scrollTarget);

      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
        setScrollTarget("");
      }
    }
  }, [page, scrollTarget]);

  const handleLogin = () => {
    setIsLoggedIn(true);
    setPage(pageAfterLogin);
  };

  const handleLogout = () => {
    localStorage.removeItem("roamly_token");
    localStorage.removeItem("roamly_email");
    localStorage.removeItem("roamly_user_id");

    setIsLoggedIn(false);
    setSelectedDestination(null);
    setPage("home");

    navigate("/");
  };

  const handleNavigation = (targetPage) => {
    if (isLoggedIn) {
      setPage(targetPage);
    } else {
      setPageAfterLogin(targetPage);
      setPage("auth");
    }
  };

  const handlePlanTrip = (destination) => {
    setSelectedDestination(destination || null);
    setPage("planner");
  };

  const handleFeaturesNavigation = () => {
    setScrollTarget("features");
    setPage("home");
  };

  return (
    <Routes>

      {/* Public Shared Trip Page */}
      <Route
        path="/shared/:shareToken"
        element={<SharedTrip />}
      />

      {/* Individual Trip Details Page */}
      <Route
        path="/trips/:tripId"
        element={
          isLoggedIn ? (
            <TripDetails
              onBack={() => navigate("/")}
            />
          ) : (
            <Auth
              onBack={() => navigate("/")}
              onSuccess={handleLogin}
            />
          )
        }
      />

      {/* Existing Application Pages */}
      <Route
        path="*"
        element={
          <div className="app">

            {page === "emailVerified" && (
              <main className="planner-container">
                <div
                  className="planner-card"
                  style={{
                    maxWidth: "520px",
                    margin: "70px auto",
                    textAlign: "center",
                    padding: "45px 30px"
                  }}
                >
                  <div
                    style={{
                      fontSize: "65px",
                      marginBottom: "15px"
                    }}
                  >
                    ✉️
                  </div>

                  <h1
                    style={{
                      color: "#8066BD",
                      fontFamily: "Playfair Display, serif"
                    }}
                  >
                    Email Verified!
                  </h1>

                  <p
                    style={{
                      fontSize: "16px",
                      lineHeight: "1.7",
                      color: "#665B79",
                      margin: "18px 0 28px"
                    }}
                  >
                    Your email address has been successfully verified.
                    Your Roamly account is now ready!
                  </p>

                  <button
                    className="primary-btn generate-btn"
                    onClick={() => setPage("auth")}
                  >
                    Continue to Roamly ✈️
                  </button>

                  <p
                    style={{
                      marginTop: "20px",
                      color: "#8B7DA5",
                      fontSize: "13px"
                    }}
                  >
                    Your next adventure awaits!
                  </p>
                </div>
              </main>
            )}

            {page === "home" && (
              <Home
                onStart={() => handleNavigation("planner")}
                onExplore={() => handleNavigation("exploreDestinations")}
                onFeatures={handleFeaturesNavigation}
              />
            )}

            {page === "auth" && (
              <Auth
                onBack={() => setPage("home")}
                onSuccess={handleLogin}
              />
            )}

            {page === "exploreDestinations" && isLoggedIn && (
              <ExploreDestinations
                onBack={() => setPage("home")}
                onPlanTrip={handlePlanTrip}
                onPlan={() => handlePlanTrip(null)}
                onFeatures={handleFeaturesNavigation}
                onLogout={handleLogout}
                onViewProfile={() => setPage("profile")}
              />
            )}

            {page === "planner" && isLoggedIn && (
              <Planner
                onBack={() => setPage("home")}
                onLogout={handleLogout}
                onViewSavedTrips={() => setPage("savedTrips")}
                onViewProfile={() => setPage("profile")}
                onViewPackingChecklist={() => setPage("packingChecklist")}
                onViewSavedPackingLists={() => setPage("savedPackingLists")}
                initialDestination={selectedDestination}
              />
            )}

            {page === "savedTrips" && isLoggedIn && (
              <SavedTrips
                onBack={() => setPage("planner")}
                onViewTrip={(tripId) => navigate(`/trips/${tripId}`)}
              />
            )}

            {page === "profile" && isLoggedIn && (
              <Profile
                onBack={() => setPage("home")}
                onPlan={() => setPage("planner")}
                onViewSavedTrips={() => setPage("savedTrips")}
                onLogout={handleLogout}
              />
            )}

            {page === "packingChecklist" && isLoggedIn && (
              <PackingChecklist
                onBack={() => setPage("planner")}
              />
            )}

            {page === "savedPackingLists" && isLoggedIn && (
              <SavedPackingLists
                onBack={() => setPage("planner")}
              />
            )}

          </div>
        }
      />

    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
