import { useState, useEffect } from "react";
import "../styles/Home.css";
import LoadingGhost from "./LoadingGhost";

function Home({ setPage }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/products`)
      .then((res) => res.json())
      .then((data) => {
        console.log("Products fetched:", data); // DEBUG
        if (data.success) setProducts(data.products);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch products", err);
        setLoading(false);
      });
  }, []);

  const orderNow = (id, name, image, price) => {
    localStorage.setItem(
      "selectedProduct",
      JSON.stringify({ _id: id, name, image, price })
    );
    setPage("product");
  };

  return (
    <div className="home-dashboard">

      {/* Navbar is now global in App.jsx */}


      <div className="content-wrapper">
        <div className="hero-section">
          <div className="hero-text">
            <h1>Your Creativity, Your Style</h1>
            <p>Design custom apparel with the power of AI.</p>
            <button className="cta-btn" onClick={() => setPage("imagegen")}>Start Designing</button>
          </div>
        </div>

        <section id="menu" className="products-section">
          <h2>Featured Styles</h2>
          <div className="card-grid">
            {loading && (
              <div style={{ gridColumn: "1 / -1" }}>
                <LoadingGhost text="Loading products..." />
              </div>
            )}
            {products.map((product) => (
              <article key={product._id} className="product-card">
                <img src={product.image} alt={product.name} />
                <div className="card-info">
                  <h3>{product.name}</h3>
                  <p>{product.category || "Premium Collection"}</p>
                  <div className="price-row">
                    <span className="price">Rs. {product.price}</span>
                    <button
                      className="add-btn"
                      onClick={() => orderNow(product._id, product.name, product.image, product.price)}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </article>
            ))}


          </div>
        </section>

        {/* ===== ABOUT ===== */}
        <section id="about" className="about-section">
          <h2>About Us</h2>
          <p>
            <strong>Custom Studio</strong> is your premier destination for personalized fashion.
            We combine high-quality fabrics with cutting-edge AI technology to help you
            create unique style statements. From classic cuts to streetwear trends,
            everything is customizable to your taste.
          </p>
        </section>

        {/* ===== FOOTER / CONTACT ===== */}
        <footer id="contact" className="site-footer">
          <h2>Contact Us</h2>
          <div className="contact-info">
            <p>Email: support@customstudio.com</p>
            <p>Phone: +91 98765 43210</p>
            <p>Address: 123 Fashion Avenue, Creative City</p>
          </div>
          <p className="copyright">© 2025 Custom Studio. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}

export default Home;
