import { useState } from "react";
import { useToast } from "../context/ToastContext";
import "../styles/Auth.css";

function SignUp({ setPage }) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1); // 1: Details, 2: OTP
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);

    const API = import.meta.env.VITE_API_URL;

    try {
      const res = await fetch(`${API}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setStep(2); // Move to OTP step
        showToast({ type: "success", message: "OTP sent to your email" });
      } else {
        showToast({ type: "error", message: data.message || "Signup failed" });
      }
    } catch (err) {
      showToast({ type: "error", message: "Server error" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);

    const API = import.meta.env.VITE_API_URL;

    try {
      const res = await fetch(`${API}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email, otp }),
      });
      const data = await res.json();
      if (data.success) {
        showToast({ type: "success", title: "Success", message: "Account verified! Please login." });
        setPage("signin");
      } else {
        showToast({ type: "error", message: data.message || "Invalid OTP" });
      }
    } catch (err) {
      showToast({ type: "error", message: "Verification error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <video autoPlay loop muted playsInline className="video-background">
        {/* Local Video from public/videos/ */}
        <source src="/videos/background.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div className="auth-container">
        <h2>{step === 1 ? "Create Account" : "Verify Email"}</h2>

        {step === 1 ? (
          <form onSubmit={handleSignUp}>
            <input
              type="text"
              placeholder="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
            <button type="submit" disabled={loading}>
              {loading ? "Sending OTP..." : "Sign Up"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <p className="otp-instruction" style={{ marginBottom: "10px" }}>Enter code sent to {formData.email}</p>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              style={{ letterSpacing: "5px", textAlign: "center", fontSize: "1.2rem" }}
            />
            <button type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify & Create Account"}
            </button>
            <p className="auth-switch" onClick={() => setStep(1)} style={{ cursor: 'pointer', marginTop: '10px' }}>
              Change Email
            </p>
          </form>
        )}

        {step === 1 && (
          <p className="auth-switch" style={{ marginTop: "10px" }}>
            Already have an account? <span onClick={() => setPage("signin")} style={{ cursor: 'pointer', fontWeight: 'bold' }}>Sign In</span>
          </p>
        )}
      </div>
    </div>
  );
}

export default SignUp;
