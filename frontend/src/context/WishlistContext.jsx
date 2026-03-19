import { createContext, useState, useEffect, useContext } from "react";
import { useToast } from "./ToastContext";

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
    const [wishlist, setWishlist] = useState([]);
    const { showToast } = useToast();
    const userEmail = localStorage.getItem("userEmail");

    useEffect(() => {
        if (userEmail) {
            fetchWishlist();
        } else {
            setWishlist([]);
        }
    }, [userEmail]);

    const fetchWishlist = async () => {
        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/wishlist/${userEmail}`);
            const data = await res.json();
            if (data.success) {
                setWishlist(data.wishlist);
            }
        } catch (err) {
            console.error("Failed to fetch wishlist:", err);
        }
    };

    const toggleWishlist = async (product) => {
        if (!userEmail) {
            showToast({ type: "error", message: "Please login to save products" });
            return;
        }

        // Optimistic UI Update
        const isWishlisted = wishlist.some((item) => item._id === product._id);
        let newWishlist;

        if (isWishlisted) {
            newWishlist = wishlist.filter((item) => item._id !== product._id);
            showToast({ type: "info", message: "Removed from Wishlist" });
        } else {
            newWishlist = [...wishlist, product];
            showToast({ type: "success", message: "Added to Wishlist ❤️" });
        }
        setWishlist(newWishlist);

        try {
            const API = import.meta.env.VITE_API_URL;
            await fetch(`${API}/wishlist/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: userEmail, productId: product._id }),
            });
        } catch (err) {
            console.error("Wishlist toggle error:", err);
            // Revert if error (could optionally implement)
        }
    };

    const isInWishlist = (productId) => {
        return wishlist.some((item) => item._id === productId);
    };

    return (
        <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist }}>
            {children}
        </WishlistContext.Provider>
    );
};
