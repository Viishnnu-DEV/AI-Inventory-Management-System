import "../styles/Auth.css";

import { useToast } from "../context/ToastContext";

function SignIn({ setPage, setUserEmail }) {
  const { showToast } = useToast();

  const signin = () => {
    const email = document.getElementById("signinEmail").value;
    const password = document.getElementById("signinPassword").value;

    if (!email || !password) {
      showToast({ type: "warning", message: "Please fill all fields" });
      return;
    }

    // ✅ USE ENV VARIABLE
    const API = import.meta.env.VITE_API_URL;

    fetch(`${API}/signin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          localStorage.setItem("userEmail", email);
          setUserEmail(email);
          setPage("home");
          showToast({ type: "success", title: "Welcome back!", message: "Successfully logged in." });
        } else {
          showToast({ type: "error", message: "Invalid email or password" });
        }
      })
      .catch((err) => {
        console.error("Signin error:", err);
        showToast({ type: "error", message: "Server error. Please try again." });
      });
  };

  return (
    <div className="auth-page">
      <video autoPlay loop muted playsInline className="video-background">
        {/* Local Video from public/videos/ */}
        <source src="/videos/background.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <header className="main-header">

      </header>

      <div className="auth-container">
        <h2>Sign In</h2>

        <input type="email" id="signinEmail" placeholder="Email" />
        <input type="password" id="signinPassword" placeholder="Password" />

        <button onClick={signin}>Login</button>

        <p>
          Don't have an account?{" "}
          <a href="#" onClick={() => setPage("signup")}>
            Sign Up
          </a>
        </p>

        <p className="admin-link">
          <a href="#" onClick={() => setPage("admin-login")}>
            Admin Login
          </a>
        </p>
      </div>
    </div>
  );
}

export default SignIn;
