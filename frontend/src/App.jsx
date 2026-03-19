import { useState } from "react";
import "./App.css";
import { CartProvider } from "./context/CartContext";
import { AdminProvider, useAdmin } from "./context/AdminContext";
import { ToastProvider } from "./context/ToastContext";

import SignIn from "./components/SignIn";
import SignUp from "./components/SignUp";
import Home from "./components/Home";
import Product from "./components/Product";
import Order from "./components/Order";
import ImageGen from "./components/ImageGen";
import Cart from "./components/Cart";
import AdminLogin from "./components/AdminLogin";
import AdminDashboard from "./components/AdminDashboard";
import Profile from "./components/Profile";
import Gallery from "./components/Gallery";
import Sidebar from "./components/Sidebar";

import { WishlistProvider } from "./context/WishlistContext";
import Navbar from "./components/Navbar";
import Wishlist from "./components/Wishlist";

function App() {
  const [page, setPage] = useState("signin");
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem("userEmail") || "");

  const ShowSidebar = ["home", "product", "cart", "profile", "gallery", "order", "imagegen", "wishlist"].includes(page);
  const ShowNavbar = ["home", "product", "cart", "profile", "gallery", "order", "imagegen", "wishlist"].includes(page);

  return (
    <ToastProvider>
      <AdminProvider>
        <CartProvider>
          <WishlistProvider>
            <div className={ShowSidebar ? "app-layout" : ""}>
              {ShowSidebar && <Sidebar setPage={setPage} page={page} />}

              <div className={ShowSidebar ? "main-content-wrapper" : ""}>
                {ShowNavbar && <Navbar setPage={setPage} userEmail={userEmail} />}

                {page === "signin" && (
                  <SignIn setPage={setPage} setUserEmail={setUserEmail} />
                )}

                {page === "signup" && <SignUp setPage={setPage} />}

                {page === "admin-login" && <AdminLogin setPage={setPage} />}

                {page === "admin-dashboard" && <AdminDashboard setPage={setPage} />}

                {page === "profile" && <Profile setPage={setPage} userEmail={userEmail} />}

                {page === "gallery" && <Gallery setPage={setPage} />}

                {page === "home" && <Home setPage={setPage} />}

                {page === "wishlist" && <Wishlist setPage={setPage} />}

                {page === "product" && (
                  <Product setPage={setPage} userEmail={userEmail} />
                )}

                {page === "cart" && <Cart setPage={setPage} />}

                {page === "order" && <Order setPage={setPage} userEmail={userEmail} />}

                {page === "imagegen" && <ImageGen setPage={setPage} />}
              </div>
            </div>
          </WishlistProvider>
        </CartProvider>
      </AdminProvider>
    </ToastProvider>
  );
}

export default App;
