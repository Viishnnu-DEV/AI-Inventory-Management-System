import React, { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import '../styles/OrderSuccessModal.css';
import { Check } from 'lucide-react';

const OrderSuccessModal = ({ isOpen, onClose }) => {
    const [showConfetti, setShowConfetti] = useState(false);

    // Confetti logic
    useEffect(() => {
        if (isOpen) {
            setShowConfetti(true);
        } else {
            setShowConfetti(false);
        }
    }, [isOpen]);

    // Auto-close logic
    useEffect(() => {
        if (isOpen) {
            const timer = setTimeout(() => {
                onClose();
            }, 4000); // Auto close after 4 seconds
            return () => clearTimeout(timer);
        }
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="order-success-overlay">
            {showConfetti && <Confetti numberOfPieces={200} recycle={false} />}

            <div className="order-success-card">
                <div className="success-icon-container">
                    <div className="success-icon-bg">
                        <Check className="success-icon" size={48} />
                    </div>
                </div>

                <h2 className="success-title">Thank You For Your Order!</h2>
                <p className="success-subtitle">Your order has been placed successfully.</p>

                {/* Optional: Add a button if user wants to close manually before auto-close */}
                {/* <button className="view-orders-btn" onClick={onClose}>View Orders</button> */}
            </div>
        </div>
    );
};

export default OrderSuccessModal;
