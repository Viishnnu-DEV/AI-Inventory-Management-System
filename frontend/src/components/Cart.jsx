import { useCart } from "../context/CartContext";
import { ArrowLeft } from "lucide-react";
import "../styles/Cart.css";

function Cart({ setPage }) {
    const { cart, removeFromCart, getCartTotal } = useCart();

    if (cart.length === 0) {
        return (
            <div className="cart-page">
                <h2>Your Cart is Empty</h2>
                <button className="go-shopping-btn" onClick={() => setPage("home")}>Go Shopping</button>
            </div>
        );
    }

    return (
        <div className="cart-page">
            <button className="back-button" onClick={() => setPage("home")}>
                <ArrowLeft size={20} />
            </button>
            <h1>Your Cart</h1>
            <div className="cart-items">
                {cart.map((item) => (
                    <div key={item.id} className="cart-item">
                        <img src={item.image} alt={item.name} />
                        <div className="item-details">
                            <h3>{item.name}</h3>
                            <p>Size: {item.size}</p>
                            <p>Price: Rs. {item.price}</p>
                            <button
                                className="remove-btn"
                                onClick={() => removeFromCart(item.id)}
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="cart-summary">
                <h3>Total: Rs. {getCartTotal()}</h3>
                <button className="checkout-btn" onClick={() => setPage("order")}>
                    Proceed to Checkout
                </button>
                <button className="back-btn" onClick={() => setPage("home")}>
                    Continue Shopping
                </button>
            </div>
        </div>
    );
}

export default Cart;
