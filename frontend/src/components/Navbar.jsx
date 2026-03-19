import { useState } from "react";
import { useWishlist } from "../context/WishlistContext";
import { User, Heart } from "lucide-react";
import "../styles/Home.css"; // Reuse existing styles or create new ones

function Navbar({ setPage, userEmail }) {
    const { wishlist } = useWishlist();

    return (
        <header className="top-bar">
            <div className="brand" onClick={() => setPage("home")} style={{ cursor: "pointer" }}>
                <h2>Custom Studio</h2>
            </div>

            <div className="nav-actions" style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                {/* Wishlist Icon */}
                <div
                    className="nav-icon-container"
                    onClick={() => setPage("wishlist")}
                    style={{ position: "relative", cursor: "pointer" }}
                    title="Wishlist"
                >
                    <Heart size={24} color={wishlist.length > 0 ? "#e11d48" : "#333"} />
                    {wishlist.length > 0 && (
                        <span className="badge" style={{
                            position: "absolute",
                            top: "-8px",
                            right: "-8px",
                            background: "#e11d48",
                            color: "white",
                            fontSize: "0.7rem",
                            width: "18px",
                            height: "18px",
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "bold"
                        }}>
                            {wishlist.length}
                        </span>
                    )}
                </div>

                {/* Profile Icon */}
                <div
                    className="user-profile-icon"
                    onClick={() => setPage("profile")}
                    title="Profile"
                >
                    <User size={24} />
                </div>
            </div>
        </header>
    );
}

export default Navbar;
