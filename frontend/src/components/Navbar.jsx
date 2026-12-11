
function Navbar({ onHome }) {
  return (
    <nav className="navbar">
      <div className="logo">
        ✈️ Roamly
      </div>

      <div className="nav-links">
        <a href="#home" onClick={onHome}>Home</a>
        <a href="#features">Features</a>
        <span>Plan Your Trip ✨</span>
      </div>
    </nav>
  );
}

export default Navbar;
