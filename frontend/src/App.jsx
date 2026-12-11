
import { useState } from "react";
import Home from "./pages/Home";
import Planner from "./pages/Planner";
import "./index.css";

function App() {
  const [page, setPage] = useState("home");

  return (
    <div className="app">
      {page === "home" ? (
        <Home onStart={() => setPage("planner")} />
      ) : (
        <Planner onBack={() => setPage("home")} />
      )}
    </div>
  );
}

export default App;
