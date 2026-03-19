import { useState, useEffect } from "react";
import { useCart } from "../context/CartContext";
import { QrCode, CreditCard } from "lucide-react";
import "../styles/Order.css";

import { useToast } from "../context/ToastContext";
import OrderSuccessModal from "./OrderSuccessModal";

function Order({ setPage, userEmail }) {
  const { showToast } = useToast();
  const { cart, getCartTotal, clearCart } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Auto-fill details from profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!userEmail) return;
      try {
        const API = import.meta.env.VITE_API_URL;
        const res = await fetch(`${API}/user/${userEmail}`);
        const data = await res.json();
        if (data.success && data.user) {
          setCustomerName(data.user.name || "");
          setPhone(data.user.phone || "");
          setAddress(data.user.address || "");
        }
      } catch (err) {
        console.error("Autofill error:", err);
      }
    };
    fetchProfile();
  }, [userEmail]);

  const placeOrder = async (e) => {
    e.preventDefault();

    if (isSubmitting) return; // Prevent duplicate submissions

    if (!customerName || !phone || !address || !payment) {
      showToast({ type: "warning", message: "Please fill all fields and select a payment method." });
      return;
    }

    if (cart.length === 0) {
      showToast({ type: "warning", message: "Your cart is empty" });
      return;
    }

    setIsSubmitting(true);

    try {
      const API = import.meta.env.VITE_API_URL;

      const res = await fetch(`${API}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          items: cart, // Sending array of items
          totalPrice: getCartTotal(),
          customerName,
          phone,
          address,
          payment,
          createdAt: new Date(),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setShowSuccessModal(true);
        // showToast({ type: "success", title: "Order Placed", message: "Your order has been placed successfully 🎉", confetti: true });
        // clearCart();
        // setPage("home");
      } else {
        showToast({ type: "error", message: "Order failed. Please try again." });
      }
    } catch (err) {
      console.error("Order error:", err);
      showToast({ type: "error", message: "Server error. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setShowSuccessModal(false);
    clearCart();
    setPage("home");
  };

  if (cart.length === 0) return (
    <div className="order-page">
      <h2>Your cart is empty</h2>
      <button onClick={() => setPage("home")}>Go Shopping</button>
    </div>
  );

  return (
    <div className="order-page">
      <h1>Checkout</h1>

      <div className="order-summary">
        <h3>Order Summary</h3>
        {cart.map((item) => (
          <div key={item.id} className="summary-item">
            <span>{item.name} ({item.size}) x {item.quantity}</span>
            <span>Rs. {item.price * item.quantity}</span>
          </div>
        ))}
        <div className="total-row">
          <strong>Total:</strong>
          <strong>Rs. {getCartTotal()}</strong>
        </div>
      </div>

      <form onSubmit={placeOrder}>
        <label>Full Name</label>
        <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />

        <label>Phone Number</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} />

        <label>Delivery Address</label>
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} />

        <div className="payment-methods">
          <label><strong>Payment Method</strong></label>

          <div className="payment-options">
            <label className={`radio-row ${payment === 'UPI' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="payment"
                value="UPI"
                checked={payment === "UPI"}
                onChange={(e) => setPayment(e.target.value)}
              />
              <span className="radio-label"><QrCode size={18} /> UPI / QR Code</span>
            </label>

            <label className={`radio-row ${payment === 'Card' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="payment"
                value="Card"
                checked={payment === "Card"}
                onChange={(e) => setPayment(e.target.value)}
              />
              <span className="radio-label"><CreditCard size={18} /> Credit/Debit Card</span>
            </label>

            <label className={`radio-row ${payment === 'Cash on Delivery' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="payment"
                value="Cash on Delivery"
                checked={payment === "Cash on Delivery"}
                onChange={(e) => setPayment(e.target.value)}
              />
              <span className="radio-label">Cash on Delivery</span>
            </label>
          </div>

          {/* MOCK PAYMENT UI */}
          {payment === "UPI" && (
            <div className="mock-payment-ui upi-ui">
              <p>Scan to Pay</p>
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=shop@upi&pn=CustomStudio"
                alt="UPI QR Code"
                className="qr-code"
              />
              <p className="upi-id">UPI ID: <strong>shop@upi</strong></p>
            </div>
          )}

          {payment === "Card" && (
            <div className="mock-payment-ui card-ui">
              <input type="text" placeholder="Card Number (XXXX XXXX XXXX XXXX)" maxLength="19" />
              <div className="card-row">
                <input type="text" placeholder="MM/YY" maxLength="5" style={{ width: '48%' }} />
                <input type="text" placeholder="CVV" maxLength="3" style={{ width: '48%' }} />
              </div>
              <input type="text" placeholder="Cardholder Name" />
            </div>
          )}

        </div>

        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Processing..." : "Place Order"}
        </button>
      </form>

      <OrderSuccessModal
        isOpen={showSuccessModal}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default Order;
