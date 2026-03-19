import { useEffect, useState } from "react";
import "../styles/Profile.css";
import { useToast } from "../context/ToastContext";
import LoadingGhost from "./LoadingGhost";

function Profile({ setPage, userEmail }) {
    const { showToast } = useToast();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // Profile State
    const [profile, setProfile] = useState({
        name: "",
        phone: "",
        address: ""
    });
    const [isEditing, setIsEditing] = useState(false);

    // Fetch user details and orders
    useEffect(() => {
        const fetchData = async () => {
            if (!userEmail) return;

            const API = import.meta.env.VITE_API_URL;

            try {
                // Fetch User Details
                const userRes = await fetch(`${API}/user/${userEmail}`);
                const userData = await userRes.json();
                if (userData.success && userData.user) {
                    setProfile({
                        name: userData.user.name || "",
                        phone: userData.user.phone || "",
                        address: userData.user.address || ""
                    });
                }

                // Fetch Orders
                const ordersRes = await fetch(`${API}/orders/${userEmail}`);
                const ordersData = await ordersRes.json();
                if (ordersData.success) {
                    setOrders(ordersData.orders.reverse());
                }
            } catch (err) {
                console.error("Failed to fetch data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [userEmail]);

    const handleSaveProfile = async () => {
        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/user/${userEmail}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(profile)
            });
            const data = await res.json();
            if (data.success) {
                showToast({ type: "success", title: "Profile Updated", message: "Profile updated successfully!" });
                setIsEditing(false);
            } else {
                showToast({ type: "error", message: "Failed to update profile." });
            }
        } catch (err) {
            console.error("Save error:", err);
            showToast({ type: "error", message: "Error saving profile." });
        }
    };

    return (
        <div className="profile-page">
            <header className="profile-header">
                <h1>My Profile</h1>
                <p className="user-email">{userEmail}</p>
            </header>

            <div className="profile-details-section">
                <div className="section-header">
                    <h2>Personal Details</h2>
                    <button className="edit-btn" onClick={() => isEditing ? handleSaveProfile() : setIsEditing(true)}>
                        {isEditing ? "Save Changes" : "Edit Profile"}
                    </button>
                </div>

                <div className={`profile-form ${isEditing ? 'editing' : 'viewing'}`}>
                    <div className="form-group">
                        <label>Full Name</label>
                        <input
                            value={profile.name}
                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                            disabled={!isEditing}
                            placeholder="Enter your name"
                        />
                    </div>
                    <div className="form-group">
                        <label>Phone Number</label>
                        <input
                            value={profile.phone}
                            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                            disabled={!isEditing}
                            placeholder="Enter phone number"
                        />
                    </div>
                    <div className="form-group full-width">
                        <label>Delivery Address</label>
                        <textarea
                            value={profile.address}
                            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                            disabled={!isEditing}
                            placeholder="Enter your full address"
                        />
                    </div>
                </div>
            </div>

            <div className="orders-section">
                <h2>Order History</h2>

                {loading ? (
                    <LoadingGhost text="Loading orders..." />
                ) : orders.length === 0 ? (
                    <p className="no-orders">You haven't placed any orders yet.</p>
                ) : (
                    <div className="orders-list">
                        {orders.map((order) => (
                            <div key={order._id} className="order-card">
                                <div className="order-header">
                                    <div className="header-left">
                                        <span className="order-id">Order #{order._id.slice(-6).toUpperCase()}</span>
                                        <span className="order-date">Placed on {new Date(order.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    {/* ETA Message */}
                                    <div className="eta-message">
                                        {order.status === "Delivered" ? (
                                            <span className="delivered-text">Delivered on {new Date(new Date(order.createdAt).setDate(new Date(order.createdAt).getDate() + 2)).toLocaleDateString()}</span>
                                        ) : order.status === "Cancelled" ? (
                                            <span className="cancelled-text">Order Cancelled</span>
                                        ) : (
                                            <span className="arriving-text">Arriving by {new Date(new Date(order.createdAt).setDate(new Date(order.createdAt).getDate() + 2)).toDateString()}</span>
                                        )}
                                    </div>
                                </div>

                                {/* TRACKING UI */}
                                {order.status !== "Cancelled" && (
                                    <div className="tracking-container">
                                        {["Ordered", "Processing", "Shipped", "Out for Delivery", "Delivered"].map((step, index) => {
                                            const statusOrder = ["Ordered", "Processing", "Shipped", "Out for Delivery", "Delivered"];
                                            const currentStepIndex = statusOrder.indexOf(order.status || "Ordered");
                                            const isCompleted = index <= currentStepIndex;
                                            const isCurrent = index === currentStepIndex;

                                            return (
                                                <div key={step} className={`track-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                                                    <div className="step-icon">
                                                        {index < currentStepIndex ? "✔" : index + 1}
                                                    </div>
                                                    <span className="step-label">{step}</span>
                                                    {index < 4 && <div className={`progress-line ${index < currentStepIndex ? 'filled' : ''}`}></div>}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className="order-items">
                                    {order.items ? (
                                        order.items.map((item, idx) => (
                                            <div key={idx} className="order-item">
                                                <img src={item.image} alt={item.name} />
                                                <div>
                                                    <p className="item-name">{item.name}</p>
                                                    <p className="item-details">Size: {item.size}</p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="order-item">
                                            <img src={order.productImage} alt={order.productName} />
                                            <div>
                                                <p className="item-name">{order.productName}</p>
                                                <p className="item-details">Size: {order.size}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="order-footer">
                                    <strong>Total: Rs. {order.totalPrice || order.price}</strong>
                                    {/* CANCEL BUTTON */}
                                    {(!order.status || order.status === "Ordered" || order.status === "Processing") && (
                                        <button
                                            className="cancel-btn"
                                            onClick={async () => {
                                                if (!confirm("Are you sure you want to cancel this order?")) return;
                                                const API = import.meta.env.VITE_API_URL;
                                                try {
                                                    const res = await fetch(`${API}/order/${order._id}/cancel`, { method: "PUT" });
                                                    const data = await res.json();
                                                    if (data.success) {
                                                        showToast({ type: "success", message: "Order Cancelled Successfully" });
                                                        // Update state locally preventing reload
                                                        setOrders(prevOrders =>
                                                            prevOrders.map(o =>
                                                                o._id === order._id ? { ...o, status: "Cancelled" } : o
                                                            )
                                                        );
                                                    } else {
                                                        showToast({ type: "error", message: data.message || "Failed to cancel" });
                                                    }
                                                } catch (err) {
                                                    showToast({ type: "error", message: "Error cancelling order" });
                                                }
                                            }}
                                        >
                                            Cancel Order
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Profile;
