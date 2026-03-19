import React from "react";
import "../styles/AdminLoader.css";

function AdminLoader({ className = "" }) {
  return (
    <div className={`admin-loader ${className}`}>
      <span className="bar" />
      <span className="bar" />
      <span className="bar" />
      <span className="bar" />
    </div>
  );
}

export default AdminLoader;
