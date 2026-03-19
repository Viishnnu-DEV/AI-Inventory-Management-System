import { useState } from "react";
import { useAdmin } from "../context/AdminContext";
import "../styles/Auth.css";

function AdminLogin({ setPage }) {
    const { loginAdmin } = useAdmin();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleLogin = async (e) => { // Made async
        e.preventDefault();
        const success = await loginAdmin(email, password); // Await result
        if (success) {
            setPage("admin-dashboard");
        } else {
            setError("Invalid credentials");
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
                <h2>Admin Login</h2>
                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Admin Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="submit">Login</button>
                </form>
                {error && <p className="error">{error}</p>}
                <p className="auth-switch" style={{ marginTop: "10px" }}>
                    <span onClick={() => setPage("signin")} style={{ cursor: 'pointer', fontWeight: 'bold' }}>
                        Back to User Login
                    </span>
                </p>
            </div>
        </div>
    );
}

export default AdminLogin;
