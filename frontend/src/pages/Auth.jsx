
import { useState } from "react";
import axios from "axios";

function Auth({ onBack, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const endpoint =
        mode === "login" ? "login" : "register";

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/auth/${endpoint}`,
        { email, password }
      );

      if (mode === "login") {
        localStorage.setItem(
          "roamly_token",
          response.data.access_token
        );

        localStorage.setItem(
          "roamly_email",
          response.data.email
        );

        localStorage.setItem(
          "roamly_user_id",
          response.data.user_id
        );

        setMessage("Login successful!");
        onSuccess?.();
      } else {
        setMessage(
          "Registration successful! Please check your email to verify your account."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="planner-container">
      <button className="interest-chip" onClick={onBack}>
        ← Back to Home
      </button>

      <div className="planner-heading">
        <span className="eyebrow">
          WELCOME TO ROAMLY ✈️
        </span>

        <h1>
          {mode === "login"
            ? "Welcome back!"
            : "Create your account."}
        </h1>

        <p>Your next adventure is just a few steps away.</p>
      </div>

      <form className="planner-card" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email address</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </div>

        {error && (
          <p className="error-message">{error}</p>
        )}

        {message && <p>{message}</p>}

        <button
          className="primary-btn generate-btn"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Please wait..."
            : mode === "login"
              ? "Login"
              : "Create Account"}
        </button>

        <p>
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}
          {" "}

          <button
            type="button"
            className="interest-chip"
            onClick={() => {
              setMode(
                mode === "login" ? "register" : "login"
              );
              setError("");
              setMessage("");
            }}
          >
            {mode === "login" ? "Sign Up" : "Login"}
          </button>
        </p>
      </form>
    </main>
  );
}

export default Auth;
