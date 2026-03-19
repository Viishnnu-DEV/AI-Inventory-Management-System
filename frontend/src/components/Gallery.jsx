import { useEffect, useState } from "react";
import "../styles/Gallery.css";
import { ArrowLeft } from "lucide-react";
import LoadingGhost from "./LoadingGhost";

function Gallery({ setPage }) {
    const [designs, setDesigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const userEmail = localStorage.getItem("userEmail") || "guest";

    useEffect(() => {
        const fetchDesigns = async () => {
            try {
                const API = import.meta.env.VITE_API_URL;
                const res = await fetch(`${API}/designs/${userEmail}`);
                const data = await res.json();
                if (data.success) {
                    setDesigns(data.designs.reverse());
                }
            } catch (err) {
                console.error("Failed to fetch designs:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDesigns();
    }, [userEmail]);

    return (
        <div className="gallery-page">
            <button className="back-button" onClick={() => setPage("home")}>
                <ArrowLeft size={20} />
            </button>

            <header className="gallery-header">
                <h1>My Saved Designs</h1>
            </header>

            {loading ? (
                <LoadingGhost text="Loading designs..." />
            ) : designs.length === 0 ? (
                <p className="no-designs">No saved designs yet. Go create some!</p>
            ) : (
                <div className="designs-grid">
                    {designs.map((design) => (
                        <div key={design._id} className="design-card">
                            <img src={design.imageUrl} alt={design.prompt} />
                            <div className="design-info">
                                <p className="prompt-text">"{design.prompt}"</p>
                                <span className="date">
                                    {new Date(design.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Gallery;
