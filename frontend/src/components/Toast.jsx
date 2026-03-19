import { useEffect, useState } from 'react';
import '../styles/Toast.css';
import { playSuccessSound, triggerConfetti } from '../utils/toastUtils';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const icons = {
    success: <CheckCircle size={20} />,
    error: <AlertCircle size={20} />,
    warning: <AlertTriangle size={20} />,
    info: <Info size={20} />
};

const Toast = ({ id, type, title, message, duration, onClose, confetti }) => {
    const [isExiting, setIsExiting] = useState(false);
    const [progress, setProgress] = useState(100);

    useEffect(() => {
        // Trigger Effects on mount
        if (type === 'success') {
            playSuccessSound();
            if (confetti) triggerConfetti();
        }

        // Progress Bar & Auto Dismiss
        const startTime = Date.now();
        const endTime = startTime + duration;

        const interval = setInterval(() => {
            const now = Date.now();
            const remaining = endTime - now;
            const percentage = (remaining / duration) * 100;

            if (remaining <= 0) {
                clearInterval(interval);
                handleClose();
            } else {
                setProgress(percentage);
            }
        }, 10);

        return () => clearInterval(interval);
    }, [duration, type]);

    const handleClose = () => {
        setIsExiting(true);
        setTimeout(() => {
            onClose(id);
        }, 400); // 400ms match CSS animation
    };

    return (
        <div className={`toast toast-${type} ${isExiting ? 'toast-exit' : 'toast-enter'}`}>
            <div className="toast-icon-wrapper">
                {icons[type]}
            </div>

            <div className="toast-content">
                {title && <h4 className="toast-title">{title}</h4>}
                <p className="toast-message">{message}</p>
            </div>

            <button className="toast-close" onClick={handleClose}>
                <X size={16} />
            </button>

            {/* Progress Bar */}
            <div className="toast-progress-bg">
                <div
                    className="toast-progress-bar"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
};

export default Toast;
