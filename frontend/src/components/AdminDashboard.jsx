import React, { useEffect, useState } from "react";
import { useAdmin } from "../context/AdminContext";
import "../styles/AdminDashboard.css";
import AdminChat from "./AdminChat";
import LoadingGhost from "./LoadingGhost";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

import { useToast } from "../context/ToastContext";

function AdminDashboard({ setPage }) {
    const { showToast } = useToast();
    const { logoutAdmin, isAdmin } = useAdmin(); // Get isAdmin from context
    const [activeTab, setActiveTab] = useState("orders");
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [productsLoading, setProductsLoading] = useState(false);
    const [newProduct, setNewProduct] = useState({ name: "", price: "", image: "", category: "General", stock: { XS: 0, S: 0, M: 0, L: 0, XL: 0 } });
    const [lastRefresh, setLastRefresh] = useState(new Date());

    // SECURITY GUARD: Redirect if not admin
    useEffect(() => {
        if (!isAdmin) {
            setPage("admin-login");
        }
    }, [isAdmin, setPage]);

    // Calculate comprehensive analytics
    const analytics = React.useMemo(() => {
        if (!orders.length) return null;

        // Total Revenue
        const totalRevenue = orders.reduce((acc, o) => acc + (o.totalPrice || o.price || 0), 0);

        // Today's Revenue
        const today = new Date().setHours(0, 0, 0, 0);
        const todayOrders = orders.filter(o => new Date(o.createdAt).setHours(0, 0, 0, 0) === today);
        const todayRevenue = todayOrders.reduce((acc, o) => acc + (o.totalPrice || o.price || 0), 0);

        // This Week's Revenue
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekOrders = orders.filter(o => new Date(o.createdAt) >= weekAgo);
        const weekRevenue = weekOrders.reduce((acc, o) => acc + (o.totalPrice || o.price || 0), 0);

        // Average Order Value
        const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

        // Total Orders
        const totalOrders = orders.length;
        const todayOrdersCount = todayOrders.length;

        // Status Breakdown
        const statusCounts = {
            Pending: orders.filter(o => !o.status || o.status === 'Pending').length,
            Shipped: orders.filter(o => o.status === 'Shipped').length,
            Delivered: orders.filter(o => o.status === 'Delivered').length,
            Cancelled: orders.filter(o => o.status === 'Cancelled').length
        };

        // Last 7 Days Revenue (with all dates filled)
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            const dayOrders = orders.filter(o => {
                const orderDate = new Date(o.createdAt);
                orderDate.setHours(0, 0, 0, 0);
                return orderDate.getTime() === date.getTime();
            });

            const revenue = dayOrders.reduce((acc, o) => acc + (o.totalPrice || o.price || 0), 0);
            const count = dayOrders.length;

            last7Days.push({ date: dateStr, revenue, orders: count });
        }

        // Top Products
        const productSales = {};
        orders.forEach(order => {
            if (order.items && Array.isArray(order.items)) {
                order.items.forEach(item => {
                    if (!productSales[item.name]) {
                        productSales[item.name] = { name: item.name, quantity: 0, revenue: 0 };
                    }
                    productSales[item.name].quantity += item.quantity || 1;
                    productSales[item.name].revenue += (item.price * (item.quantity || 1));
                });
            }
        });

        const topProducts = Object.values(productSales)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);

        return {
            totalRevenue,
            todayRevenue,
            weekRevenue,
            avgOrderValue,
            totalOrders,
            todayOrdersCount,
            statusCounts,
            last7Days,
            topProducts
        };
    }, [orders]);

    const API = import.meta.env.VITE_API_URL;

    const fetchOrders = React.useCallback(async () => {
        if (!API) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const res = await fetch(`${API}/orders`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data.success) {
                setOrders(Array.isArray(data.orders) ? data.orders : []);
                setLastRefresh(new Date());
            } else setOrders([]);
        } catch (err) {
            console.error("Fetch orders:", err);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    }, [API]);

    const fetchProducts = React.useCallback(async () => {
        if (!API) return;
        setProductsLoading(true);
        try {
            const res = await fetch(`${API}/products`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data.success) setProducts(Array.isArray(data.products) ? data.products : []);
            else setProducts([]);
        } catch (err) {
            console.error("Fetch products:", err);
            setProducts([]);
        } finally {
            setProductsLoading(false);
        }
    }, [API]);

    // Load orders on mount (Orders tab); load products only when user opens Products tab
    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        if (activeTab === "products" && products.length === 0 && !productsLoading) {
            fetchProducts();
        }
    }, [activeTab, products.length, productsLoading, fetchProducts]);

    // Refresh analytics data every 30s when on that tab
    useEffect(() => {
        if (activeTab !== "analytics") return;
        const interval = setInterval(fetchOrders, 30000);
        return () => clearInterval(interval);
    }, [activeTab, fetchOrders]);

    const updateStatus = async (id, newStatus) => {
        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/order/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus }),
            });

            if (res.ok) {
                setOrders((prev) =>
                    prev.map((order) =>
                        order._id === id ? { ...order, status: newStatus } : order
                    )
                );
                showToast({ type: "success", message: `Order status updated to ${newStatus}` });
            }
        } catch (err) {
            console.error("Failed to update status:", err);
            showToast({ type: "error", message: "Failed to update status" });
        }
    };

    const addProduct = async (e) => {
        e.preventDefault();
        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/products`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newProduct),
            });
            const data = await res.json();
            if (data.success) {
                showToast({ type: "success", title: "Product Added", message: `${newProduct.name} added successfully!` });
                setProducts([...products, { ...newProduct, _id: Date.now() }]);
                setNewProduct({ name: "", price: "", image: "", category: "General", stock: { XS: 0, S: 0, M: 0, L: 0, XL: 0 } });
            }
        } catch (err) {
            console.error("Add custom product error:", err);
            showToast({ type: "error", message: "Failed to add product" });
        }
    };

    const deleteProduct = async (id) => {
        if (!confirm("Are you sure?")) return;
        try {
            const API = import.meta.env.VITE_API_URL;
            await fetch(`${API}/products/${id}`, { method: "DELETE" });
            setProducts(products.filter(p => p._id !== id));
        } catch (err) {
            console.error("Delete product error:", err);
        }
    };

    const handleLogout = () => {
        logoutAdmin();
        setPage("signin");
    };

    return (
        <div className="admin-dashboard">
            <header className="admin-header">
                <h1>Admin Dashboard</h1>
                <div className="header-actions">
                    <button
                        className={`tab-btn ${activeTab === "orders" ? "active" : ""}`}
                        onClick={() => setActiveTab("orders")}
                    >Orders</button>
                    <button
                        className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
                        onClick={() => setActiveTab("products")}
                    >Products</button>
                    <button
                        className={`tab-btn ${activeTab === "analytics" ? "active" : ""}`}
                        onClick={() => setActiveTab("analytics")}
                    >Analytics</button>
                    <button onClick={handleLogout} className="logout-btn">
                        Logout
                    </button>
                </div>
            </header>

            {activeTab === "orders" ? (
                loading ? (
                    <div className="orders-table-container">
                        <LoadingGhost text="Loading Orders..." />
                    </div>
                ) : (
                    <div className="orders-table-container">
                        <table className="orders-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Items</th>
                                    <th>Customization</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.length > 0 ? (
                                    orders.map((order) => (
                                        <tr key={order._id}>
                                            <td style={{ fontWeight: "bold", color: "#666" }}>#{order._id.slice(-6)}</td>
                                            <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                                            <td>
                                                <div className="customer-info">
                                                    <strong>{order.customerName}</strong>
                                                    <span>{order.phone}</span>
                                                    <small className="address-text">{order.address}</small>
                                                    <span className="payment-method-badge">{order.payment}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <ul className="items-list">
                                                    {order.items ? (
                                                        order.items.map((item, idx) => (
                                                            <li key={idx} className="order-item">
                                                                <img src={item.image} alt={item.name} className="item-thumb" />
                                                                <div>
                                                                    <strong>{item.name}</strong>
                                                                    <div className="item-meta">
                                                                        <span>Size: {item.size}</span>
                                                                        <span>Qty: {item.quantity}</span>
                                                                        <span>Rs. {item.price}</span>
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        ))
                                                    ) : (
                                                        <li>{order.productName} (Legacy)</li>
                                                    )}
                                                </ul>
                                            </td>
                                            <td>
                                                <ul className="customization-list">
                                                    {order.items && order.items.map((item, idx) => (
                                                        <li key={idx}>
                                                            {item.customText && (
                                                                <div className="custom-text">
                                                                    <small>Note:</small>
                                                                    <p>"{item.customText}"</p>
                                                                </div>
                                                            )}
                                                            {item.customImage && (
                                                                <div className="custom-image-preview">
                                                                    <small>Ref Image:</small>
                                                                    <a href={item.customImage} target="_blank" rel="noreferrer">
                                                                        <img src={item.customImage} alt="Client Ref" />
                                                                    </a>
                                                                </div>
                                                            )}
                                                            {!item.customText && !item.customImage && <span className="no-custom">None</span>}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                            <td><strong>Rs. {order.totalPrice || order.price}</strong></td>
                                            <td>
                                                <span className={`status-badge ${order.status || "Pending"}`}>
                                                    {order.status || "Pending"}
                                                </span>
                                            </td>
                                            <td>
                                                <select
                                                    value={order.status || "Pending"}
                                                    onChange={(e) => updateStatus(order._id, e.target.value)}
                                                    className="status-select"
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="Shipped">Shipped</option>
                                                    <option value="Delivered">Delivered</option>
                                                    <option value="Cancelled">Cancelled</option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" style={{ textAlign: "center", padding: "3rem", color: "#888" }}>
                                            No orders found yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            ) : activeTab === "analytics" ? (
                <div className="analytics-dashboard">
                    {/* Refresh Indicator */}
                    <div className="analytics-header">
                        <h2>Business Analytics</h2>
                        <div className="refresh-indicator">
                            <span className="refresh-dot"></span>
                            Last updated: {lastRefresh.toLocaleTimeString()}
                        </div>
                    </div>

                    {analytics ? (
                        <>
                            {/* KPI Cards */}
                            <div className="kpi-grid">
                                <div className="kpi-card revenue">
                                    <div className="kpi-icon">💰</div>
                                    <div className="kpi-content">
                                        <p className="kpi-label">Total Revenue</p>
                                        <h3 className="kpi-value">₹{analytics.totalRevenue.toLocaleString()}</h3>
                                        <p className="kpi-sublabel">{analytics.totalOrders} orders</p>
                                    </div>
                                </div>

                                <div className="kpi-card today">
                                    <div className="kpi-icon">📅</div>
                                    <div className="kpi-content">
                                        <p className="kpi-label">Today's Revenue</p>
                                        <h3 className="kpi-value">₹{analytics.todayRevenue.toLocaleString()}</h3>
                                        <p className="kpi-sublabel">{analytics.todayOrdersCount} orders today</p>
                                    </div>
                                </div>

                                <div className="kpi-card week">
                                    <div className="kpi-icon">📊</div>
                                    <div className="kpi-content">
                                        <p className="kpi-label">This Week</p>
                                        <h3 className="kpi-value">₹{analytics.weekRevenue.toLocaleString()}</h3>
                                        <p className="kpi-sublabel">Last 7 days</p>
                                    </div>
                                </div>

                                <div className="kpi-card average">
                                    <div className="kpi-icon">🎯</div>
                                    <div className="kpi-content">
                                        <p className="kpi-label">Avg Order Value</p>
                                        <h3 className="kpi-value">₹{Math.round(analytics.avgOrderValue).toLocaleString()}</h3>
                                        <p className="kpi-sublabel">Per transaction</p>
                                    </div>
                                </div>
                            </div>

                            {/* Charts Grid */}
                            <div className="charts-grid">
                                {/* Revenue Trend */}
                                <div className="chart-container large">
                                    <h3>Revenue Trend (Last 7 Days)</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={analytics.last7Days}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="date" stroke="#666" style={{ fontSize: '12px' }} />
                                            <YAxis stroke="#666" style={{ fontSize: '12px' }} />
                                            <Tooltip
                                                contentStyle={{
                                                    background: 'white',
                                                    border: '1px solid #ddd',
                                                    borderRadius: '8px',
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                                }}
                                                formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']}
                                            />
                                            <Legend />
                                            <Bar dataKey="revenue" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                                            <Bar dataKey="orders" fill="#10b981" radius={[8, 8, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Order Status Distribution */}
                                <div className="chart-container">
                                    <h3>Order Status Distribution</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={[
                                                    { name: 'Pending', value: analytics.statusCounts.Pending, color: '#FFBB28' },
                                                    { name: 'Shipped', value: analytics.statusCounts.Shipped, color: '#0088FE' },
                                                    { name: 'Delivered', value: analytics.statusCounts.Delivered, color: '#00C49F' },
                                                    { name: 'Cancelled', value: analytics.statusCounts.Cancelled, color: '#FF8042' }
                                                ]}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }) => percent > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : ''}
                                                outerRadius={100}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {[
                                                    { name: 'Pending', value: analytics.statusCounts.Pending, color: '#FFBB28' },
                                                    { name: 'Shipped', value: analytics.statusCounts.Shipped, color: '#0088FE' },
                                                    { name: 'Delivered', value: analytics.statusCounts.Delivered, color: '#00C49F' },
                                                    { name: 'Cancelled', value: analytics.statusCounts.Cancelled, color: '#FF8042' }
                                                ].map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    background: 'white',
                                                    border: '1px solid #ddd',
                                                    borderRadius: '8px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    {/* Status Summary */}
                                    <div className="status-summary">
                                        <div className="status-item">
                                            <span className="status-dot pending"></span>
                                            <span>Pending: {analytics.statusCounts.Pending}</span>
                                        </div>
                                        <div className="status-item">
                                            <span className="status-dot shipped"></span>
                                            <span>Shipped: {analytics.statusCounts.Shipped}</span>
                                        </div>
                                        <div className="status-item">
                                            <span className="status-dot delivered"></span>
                                            <span>Delivered: {analytics.statusCounts.Delivered}</span>
                                        </div>
                                        <div className="status-item">
                                            <span className="status-dot cancelled"></span>
                                            <span>Cancelled: {analytics.statusCounts.Cancelled}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Top Products */}
                                <div className="chart-container">
                                    <h3>Top 5 Products by Revenue</h3>
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={analytics.topProducts} layout="vertical">
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis type="number" stroke="#666" style={{ fontSize: '12px' }} />
                                            <YAxis dataKey="name" type="category" width={120} stroke="#666" style={{ fontSize: '11px' }} />
                                            <Tooltip
                                                contentStyle={{
                                                    background: 'white',
                                                    border: '1px solid #ddd',
                                                    borderRadius: '8px'
                                                }}
                                                formatter={(value, name) => {
                                                    if (name === 'revenue') return [`₹${value.toLocaleString()}`, 'Revenue'];
                                                    return [value, 'Quantity'];
                                                }}
                                            />
                                            <Legend />
                                            <Bar dataKey="revenue" fill="#8b5cf6" radius={[0, 8, 8, 0]} />
                                            <Bar dataKey="quantity" fill="#ec4899" radius={[0, 8, 8, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="empty-analytics">
                            <p>No data available yet. Start receiving orders to see analytics!</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="products-manager">
                    <div className="add-product-panel">
                        <h3>Add New Product</h3>
                        <form onSubmit={addProduct}>
                            <div className="form-group">
                                <label>Product Name</label>
                                <input
                                    placeholder="Enter product name"
                                    value={newProduct.name}
                                    onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Price (Rs)</label>
                                <input
                                    placeholder="Enter price"
                                    type="number"
                                    value={newProduct.price}
                                    onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Image URL</label>
                                <input
                                    placeholder="Paste image link"
                                    value={newProduct.image}
                                    onChange={e => setNewProduct({ ...newProduct, image: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Category</label>
                                <input
                                    placeholder="e.g. T-Shirt, Hoodie"
                                    value={newProduct.category}
                                    onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                                />
                            </div>

                            <h4>Initial Stock per Size:</h4>
                            <div className="mini-stock-grid">
                                {["XS", "S", "M", "L", "XL"].map(size => (
                                    <div key={size} className="mini-stock-item">
                                        <label>{size}</label>
                                        <input
                                            type="number"
                                            min="0"
                                            style={{ width: '40px', padding: '4px' }}
                                            value={newProduct.stock ? newProduct.stock[size] : 0}
                                            onChange={e => setNewProduct({
                                                ...newProduct,
                                                stock: { ...newProduct.stock, [size]: parseInt(e.target.value) || 0 }
                                            })}
                                        />
                                    </div>
                                ))}
                            </div>

                            <button type="submit" className="add-btn" style={{ marginTop: '20px' }}>Add Product</button>
                        </form>
                    </div>

                    <div className="products-list-panel">
                        <h3>Current Products Inventory</h3>
                        {productsLoading ? (
                            <div className="empty-state">
                                <LoadingGhost text="Loading Products..." />
                            </div>
                        ) : products.length === 0 ? (
                            <div className="empty-state">
                                <p>No products yet. Add your first product using the form!</p>
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <table className="products-table">
                                    <thead>
                                        <tr>
                                            <th>Image</th>
                                            <th>Details</th>
                                            <th>Price</th>
                                            <th>Stock</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {products.map(p => (
                                            <tr key={p._id}>
                                                <td>
                                                    <img src={p.image} alt={p.name} className="product-thumb-small" />
                                                </td>
                                                <td>
                                                    <div className="product-details-cell">
                                                        <strong>{p.name}</strong>
                                                        <small className="category-badge">{p.category || 'General'}</small>
                                                    </div>
                                                </td>
                                                <td>Rs. {p.price}</td>
                                                <td>
                                                    <div className="mini-stock-grid">
                                                        {["XS", "S", "M", "L", "XL"].map(size => (
                                                            <div key={size} className="mini-stock-item">
                                                                <label>{size}</label>
                                                                <div className="stock-control-group">
                                                                    <button onClick={() => {
                                                                        const updatedProducts = products.map(prod => {
                                                                            if (prod._id === p._id) {
                                                                                const newStock = { ...(prod.stock || { XS: 0, S: 0, M: 0, L: 0, XL: 0 }) };
                                                                                newStock[size] = Math.max(0, (newStock[size] || 0) - 1);
                                                                                return { ...prod, stock: newStock, hasChanges: true };
                                                                            }
                                                                            return prod;
                                                                        });
                                                                        setProducts(updatedProducts);
                                                                    }}>-</button>
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        className="stock-input"
                                                                        style={{ width: '50px', padding: '4px', textAlign: 'center', margin: '0 5px' }}
                                                                        value={p.stock ? p.stock[size] : 0}
                                                                        onChange={(e) => {
                                                                            const val = parseInt(e.target.value) || 0;
                                                                            const updatedProducts = products.map(prod => {
                                                                                if (prod._id === p._id) {
                                                                                    const newStock = { ...(prod.stock || { XS: 0, S: 0, M: 0, L: 0, XL: 0 }) };
                                                                                    newStock[size] = val;
                                                                                    return { ...prod, stock: newStock, hasChanges: true };
                                                                                }
                                                                                return prod;
                                                                            });
                                                                            setProducts(updatedProducts);
                                                                        }}
                                                                    />
                                                                    <button onClick={() => {
                                                                        const updatedProducts = products.map(prod => {
                                                                            if (prod._id === p._id) {
                                                                                const newStock = { ...(prod.stock || { XS: 0, S: 0, M: 0, L: 0, XL: 0 }) };
                                                                                newStock[size] = (newStock[size] || 0) + 1;
                                                                                return { ...prod, stock: newStock, hasChanges: true };
                                                                            }
                                                                            return prod;
                                                                        });
                                                                        setProducts(updatedProducts);
                                                                    }}>+</button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    {p.hasChanges && (
                                                        <button
                                                            className="status-badge"
                                                            style={{
                                                                marginTop: '10px',
                                                                background: '#1a1a1a',
                                                                color: 'white',
                                                                border: 'none',
                                                                cursor: 'pointer'
                                                            }}
                                                            onClick={() => {
                                                                const stockPayload = {};
                                                                Object.keys(p.stock || {}).forEach(key => {
                                                                    stockPayload[key] = parseInt(p.stock[key] || 0);
                                                                });

                                                                fetch(`${import.meta.env.VITE_API_URL}/products/${p._id}`, {
                                                                    method: "PUT",
                                                                    headers: { "Content-Type": "application/json" },
                                                                    body: JSON.stringify({ stock: stockPayload })
                                                                }).then(() => {
                                                                    showToast({ type: "success", message: "Stock Updated!" });
                                                                    const updatedProducts = products.map(prod =>
                                                                        prod._id === p._id ? { ...prod, hasChanges: false } : prod
                                                                    );
                                                                    setProducts(updatedProducts);
                                                                });
                                                            }}
                                                        >
                                                            Save Changes
                                                        </button>
                                                    )}
                                                </td>
                                                <td>
                                                    <button onClick={() => deleteProduct(p._id)} className="delete-btn-icon" title="Delete">
                                                        🗑️
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
            <AdminChat />
        </div>
    );
}

export default AdminDashboard;
