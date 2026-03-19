import { useState } from "react";
import "../styles/Sidebar.css";
import {
    Home as HomeIcon,
    ShoppingBag,
    User,
    Image as ImageIcon,
    LogOut,
    Menu,
    Info,
    Phone,
    Shirt,
    LayoutDashboard
} from "lucide-react";

function Sidebar({ setPage, page }) {
    const [isOpen, setIsOpen] = useState(true);

    const logout = () => {
        localStorage.removeItem("userEmail");
        setPage("signin");
    };

    const menuItems = [
        { id: "home", label: "Home", icon: HomeIcon },
        { id: "imagegen", label: "AI Designer", icon: ImageIcon },
        { id: "cart", label: "Cart", icon: ShoppingBag },
        { id: "profile", label: "Profile", icon: User },
        { id: "gallery", label: "My Gallery", icon: Shirt },
    ];

    return (
        <aside className={`sidebar ${isOpen ? "open" : "closed"}`}>
            <div className="sidebar-header">
                <div className="brand">
                    <LayoutDashboard size={28} className="brand-icon" />
                    {isOpen && <h1 className="brand-title">Menu</h1>}
                </div>
                <button className="toggle-btn" onClick={() => setIsOpen(!isOpen)}>
                    <Menu size={24} />
                </button>
            </div>

            <nav className="sidebar-nav">
                <ul>
                    {menuItems.map((item) => (
                        <li key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`}>
                            <a href="#" onClick={() => setPage(item.id)}>
                                <item.icon size={22} />
                                {isOpen && <span>{item.label}</span>}
                            </a>
                        </li>
                    ))}

                    <li className="divider"></li>

                    <li className="nav-item">
                        <a href="#about" onClick={() => page !== "home" && setPage("home")}>
                            <Info size={22} />
                            {isOpen && <span>About Us</span>}
                        </a>
                    </li>
                    <li className="nav-item">
                        <a href="#contact" onClick={() => page !== "home" && setPage("home")}>
                            <Phone size={22} />
                            {isOpen && <span>Contact</span>}
                        </a>
                    </li>
                </ul>
            </nav>

            <div className="sidebar-footer">
                <button onClick={logout} className="logout-btn">
                    <LogOut size={22} />
                    {isOpen && <span>Logout</span>}
                </button>
            </div>
        </aside>
    );
}

export default Sidebar;
