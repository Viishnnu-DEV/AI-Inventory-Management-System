import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import "../styles/Product.css";
import { useWishlist } from "../context/WishlistContext";
import { Heart } from "lucide-react";
import LoadingGhost from "./LoadingGhost";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL"];

function Product({ setPage }) {
  const { showToast } = useToast();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true); // Add explicit loading state
  const [size, setSize] = useState("");
  const [customText, setCustomText] = useState("");
  const [customImage, setCustomImage] = useState("");

  useEffect(() => {
    const savedProduct = localStorage.getItem("selectedProduct");
    if (!savedProduct) {
      setLoading(false);
      return;
    }
    const initialData = JSON.parse(savedProduct);
    if (!initialData._id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const API = import.meta.env.VITE_API_URL;

    const fetchLiveStock = () => {
      fetch(`${API}/products/${initialData._id}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.product) {
            setProduct(data.product);
          }
        })
        .catch((err) => console.error("Live stock fetch failed", err))
        .finally(() => setLoading(false));
    };

    fetchLiveStock();

    // Poll every 8s only when tab is visible (saves requests when user is away)
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") fetchLiveStock();
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const { addToCart } = useCart();

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 500000) {
        showToast({ type: "warning", message: "File is too large. Please upload an image under 500KB." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomImage(reader.result);
        showToast({ type: "success", message: "Image uploaded successfully" });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddToCart = () => {
    if (!size) {
      showToast({ type: "warning", message: "Please select a size" });
      return;
    }
    addToCart({ ...product, size, customText, customImage });
    showToast({ type: "success", title: "Added to Cart", message: `${product.name} (${size}) added to your cart.`, confetti: true });
  };

  const buyNow = () => {
    if (!size) {
      showToast({ type: "warning", message: "Please select a size" });
      return;
    }
    addToCart({ ...product, size, customText, customImage });
    setPage("cart");
  };

  if (loading) return <div className="page loading"><LoadingGhost text="Loading product details..." /></div>;
  if (!product) return <div className="page error">Product not found.</div>;

  // Normalize Stock Data
  const stockData = product.stock || {};

  return (
    <div className="page">
      <div className="layout">
        {/* LEFT */}
        <div className="product-image">
          <img src={product.image} alt={product.name} />
        </div>

        {/* RIGHT */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2>{product.name}</h2>
            <button
              onClick={() => toggleWishlist(product)}
              style={{ background: "none", border: "none", cursor: "pointer", padding: "8px" }}
            >
              <Heart
                size={28}
                fill={isInWishlist(product._id) ? "#e11d48" : "none"}
                color={isInWishlist(product._id) ? "#e11d48" : "#333"}
                className={isInWishlist(product._id) ? "heart-anim" : ""}
              />
            </button>
          </div>
          <div className="price">Rs. {product.price}</div>
          <p className="subtitle">Customize size and design details</p>

          <label>Select Size</label>
          <div className="sizes">
            {SIZE_ORDER.map((s) => {
              // Strict Logic: Use real stock or 0.
              const stockCount = parseInt(stockData[s] ?? 0);

              const isOutOfStock = stockCount <= 0;
              const isLowStock = stockCount > 0 && stockCount <= 20;

              return (
                <div key={s} className="size-container">
                  <button
                    className={`size-btn ${size === s ? "selected" : ""}`}
                    onClick={() => !isOutOfStock && setSize(s)}
                    disabled={isOutOfStock}
                    title={isOutOfStock ? "Out of Stock" : isLowStock ? `Only ${stockCount} left!` : "In Stock"}
                  >
                    {s}
                  </button>
                  {/* Subtle Low Stock Text - Only if <= 20 AND > 0 */}
                  {isLowStock && (
                    <span className="stock-warning-text">Only {stockCount} left</span>
                  )}
                  {isOutOfStock && (
                    <span className="stock-warning-text out">Out of stock</span>
                  )}
                </div>
              );
            })}
          </div>

          <label>Customization Details</label>
          <textarea
            placeholder="Print placement, fit type, wash intensity, sleeve style"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
          />

          <label>Upload Reference Image</label>
          <label className="upload">
            <input type="file" accept="image/*" onChange={handleImageUpload} />
            <p>{customImage ? "Image Uploaded!" : "Click to upload image reference"}</p>
          </label>
          {customImage && <img src={customImage} alt="Preview" className="upload-preview" style={{ width: '60px', height: '60px', objectFit: 'cover', marginTop: '10px', borderRadius: '4px' }} />}

          <div className="action-buttons">
            <button className="btn add-cart" onClick={handleAddToCart}>
              Add to Cart
            </button>
            <button className="btn buy-now" onClick={buyNow}>
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div >
  );
}

export default Product;
