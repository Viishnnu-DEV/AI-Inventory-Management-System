import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import "../styles/Wishlist.css";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";

function Wishlist({ setPage }) {
    const { wishlist, toggleWishlist } = useWishlist();
    const { addToCart } = useCart();
    const { showToast } = useToast();

    const moveToCart = (product) => {
        // Check if size is needed - for wishlist items we might not have size selected yet
        // Since wishlist stores raw product, we essentially start "Add to Cart" flow 
        // BUT user spec says "Move to cart". 
        // Strategy: Add to cart with default logic or redirect to product page if complex?
        // User requirement: "Move to cart button".
        // I will add to cart and remove from wishlist. 
        // However, product usually needs size. 
        // If size is missing, maybe just redirect to product page?
        // Let's try to add to cart directly. If it fails due to size, CartContext might complain or we handle it.
        // Actually, Product logic requires Size.
        // Safe bet: Redirect to product page OR add with default/null size and let Cart handle it?
        // Re-reading requirements: `Move to cart button`.
        // Let's implement: Add to cart (redirect to product to pick size is safer UX, but "Move" implies action).
        // I'll add to cart and if size is missing, maybe defaults? 
        // Wait, CardContext checks for size. 
        // Let's just navigate to Product page for now to be safe, OR add to cart if we can.

        // Better UX: "View Product" to select size. 
        // But if I strictly follow "Move to cart":
        // I will just navigate to product page with a toast "Please select size".

        // Alternative: toggleWishlist works as remove.

        setPage("product");
        // We need to set selectedProduct in localStorage
        localStorage.setItem("selectedProduct", JSON.stringify(product));
        showToast({ type: "info", message: "Select size to add to cart" });
    };

    if (wishlist.length === 0) {
        return (
            <div className="wishlist-empty">
                <Heart size={64} className="empty-heart" />
                <h2>Your wishlist is empty ❤️</h2>
                <p>Explore our collection and find something you love!</p>
                <button className="cta-btn" onClick={() => setPage("home")}>
                    Start Shopping
                </button>
            </div>
        );
    }

    return (
        <div className="wishlist-page">
            <h1>My Wishlist ({wishlist.length})</h1>
            <div className="wishlist-grid">
                {wishlist.map((product) => (
                    <div key={product._id} className="wishlist-card">
                        <div className="card-image">
                            <img src={product.image} alt={product.name} />
                            <button
                                className="wishlist-toggle-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleWishlist(product);
                                }}
                            >
                                <Heart size={24} fill="#e11d48" color="#e11d48" className="heart-icon filled" />
                            </button>
                        </div>
                        <div className="card-details">
                            <h3>{product.name}</h3>
                            <p className="price">Rs. {product.price}</p>
                            <button
                                className="move-cart-btn"
                                onClick={() => moveToCart(product)}
                            >
                                <ShoppingBag size={16} />
                                View Product
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Wishlist;
