
function Navbar({
  onHome,
  onFeatures,
  onLogout,
  isLoggedIn,
  onPlan,
  onProfile
}) {
  return (
    <nav className="navbar">
      <div className="logo">
        ✈️ Roamly
      </div>

      <div className="nav-links">
        <a
          href="#home"
          onClick={(e) => {
            if (onHome) {
              e.preventDefault();
              onHome();
            }
          }}
        >
          Home
        </a>

        <a
          href="#features"
          onClick={(e) => {
            if (onFeatures) {
              e.preventDefault();
              onFeatures();
            }
          }}
        >
          Features
        </a>

        <span
          onClick={onPlan}
          className="nav-plan"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter") onPlan?.();
          }}
        >
          Plan Your Trip ✨
        </span>

        {isLoggedIn && (
          <span
            onClick={onProfile}
            className="nav-plan"
            role="button"
            tabIndex={0}
          >
            My Profile
          </span>
        )}

        {isLoggedIn && (
          <button
            className="nav-logout"
            onClick={onLogout}
          >
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
