
// Success Sound (Soft modern ping)
const successSound = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-software-interface-start-2574.mp3");
successSound.volume = 0.5;

export const playSuccessSound = () => {
    try {
        successSound.currentTime = 0;
        successSound.play().catch(e => console.log("Audio play failed (user interaction required first):", e));
    } catch (err) {
        console.error("Sound error:", err);
    }
};

// Simple Confetti Generator (Canvas-based)
export const triggerConfetti = () => {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '10000';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'];

    for (let i = 0; i < 100; i++) {
        particles.push({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
            vx: (Math.random() - 0.5) * 20,
            vy: (Math.random() - 0.5) * 20 - 10,
            gravity: 0.5,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 10 + 5,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10
        });
    }

    let animationId;
    const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let activeParticles = false;

        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.rotation += p.rotationSpeed;
            p.size *= 0.96; // Shrink

            if (p.size > 0.5) {
                activeParticles = true;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rotation * Math.PI) / 180);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                ctx.restore();
            }
        });

        if (activeParticles) {
            animationId = requestAnimationFrame(animate);
        } else {
            document.body.removeChild(canvas);
            cancelAnimationFrame(animationId);
        }
    };

    animate();

    // Safety cleanup
    setTimeout(() => {
        if (document.body.contains(canvas)) {
            document.body.removeChild(canvas);
            cancelAnimationFrame(animationId);
        }
    }, 3000);
};
