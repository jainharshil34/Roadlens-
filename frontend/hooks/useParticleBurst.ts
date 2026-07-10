export function useParticleBurst() {
  const burst = (clientX: number, clientY: number, count = 12) => {
    const isMobile = window.matchMedia("(pointer: coarse)").matches;
    if (isMobile) return;

    for (let i = 0; i < count; i++) {
      const particle = document.createElement("div");
      particle.className = "click-particle";
      particle.style.left = `${clientX}px`;
      particle.style.top = `${clientY}px`;

      document.body.appendChild(particle);

      const angle = (i / count) * Math.PI * 2;
      const velocity = 65 + Math.random() * 45;
      const destX = Math.cos(angle) * velocity;
      const destY = Math.sin(angle) * velocity;

      particle.animate(
        [
          { transform: "translate(0, 0) scale(1.5)", opacity: 1 },
          { transform: `translate(${destX}px, ${destY}px) scale(0)`, opacity: 0 },
        ],
        {
          duration: 550 + Math.random() * 150,
          easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
          fill: "forwards",
        }
      );

      setTimeout(() => {
        particle.remove();
      }, 700);
    }
  };

  return { burst };
}
