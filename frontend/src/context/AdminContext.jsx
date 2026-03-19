import { createContext, useState, useContext, useEffect } from "react";

const AdminContext = createContext();

export const useAdmin = () => useContext(AdminContext);

export const AdminProvider = ({ children }) => {
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        const adminStatus = localStorage.getItem("isAdmin");
        if (adminStatus === "true") {
            setIsAdmin(true);
        }
    }, []);

    const loginAdmin = async (email, password) => { // Changed username to email
        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/admin/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();

            if (data.success) {
                setIsAdmin(true);
                localStorage.setItem("isAdmin", "true");
                return true;
            } else {
                return false;
            }
        } catch (err) {
            console.error("Admin login error:", err);
            return false;
        }
    };

    const logoutAdmin = () => {
        setIsAdmin(false);
        localStorage.removeItem("isAdmin");
    };

    return (
        <AdminContext.Provider value={{ isAdmin, loginAdmin, logoutAdmin }}>
            {children}
        </AdminContext.Provider>
    );
};
