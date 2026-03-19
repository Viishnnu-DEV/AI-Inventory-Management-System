import { useState, useRef, useEffect } from "react";
import { Send, Bot, X } from "lucide-react";
import "../styles/AdminChat.css";


function AdminChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { text: "Hello Admin! Ask me about sales, orders, or top products. First reply may take a few seconds.", sender: "bot" }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = { text: input, sender: "user" };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            const API = import.meta.env.VITE_API_URL;
            const res = await fetch(`${API}/admin/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: userMsg.text })
            });
            const data = await res.json();

            const botMsg = {
                text: data.success ? data.response : "Sorry, I encountered an error.",
                sender: "bot"
            };
            setMessages(prev => [...prev, botMsg]);
        } catch (err) {
            setMessages(prev => [...prev, { text: "Network error. Please try again.", sender: "bot" }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {/* Floating Button */}
            {!isOpen && (
                <button className="admin-chat-toggle" onClick={() => setIsOpen(true)}>
                    <Bot size={24} />
                    <span>AI Analyst</span>
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div className="admin-chat-window">
                    <div className="chat-header">
                        <div className="header-title">
                            <Bot size={20} />
                            <h3>Store AI Analyst</h3>
                        </div>
                        <button onClick={() => setIsOpen(false)}><X size={18} /></button>
                    </div>

                    <div className="chat-messages">
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`message ${msg.sender}`}>
                                <div className="message-bubble">
                                    {msg.sender === 'bot' && <Bot size={14} className="bot-icon-inline" />}
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="message bot">
                                <div className="message-bubble typing-indicator">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="chat-input-area" onSubmit={handleSend}>
                        <input
                            type="text"
                            placeholder="Ask about revenue, orders..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                        <button type="submit" disabled={loading}>
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}

export default AdminChat;
