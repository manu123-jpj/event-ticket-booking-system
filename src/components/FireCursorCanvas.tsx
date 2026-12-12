import { useEffect, useRef } from 'react';

interface FireCursorCanvasProps {
  enabled: boolean;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hueOffset: number;
}

const MAX_PARTICLES = 180;

export function FireCursorCanvas({ enabled }: FireCursorCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const particles: EmberParticle[] = [];
    let lastPointer: { x: number; y: number } | null = null;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnParticles = (x: number, y: number, count: number, boost = 1) => {
      for (let i = 0; i < count; i += 1) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const angle = (Math.random() - 0.5) * Math.PI * 0.9;
        const speed = (0.4 + Math.random() * 1.6) * boost;
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.sin(angle) * speed * 0.85,
          vy: -(0.9 + Math.random() * 1.9) * boost,
          size: 2.2 + Math.random() * 4.5,
          life: 0,
          maxLife: 24 + Math.random() * 26,
          hueOffset: Math.random(),
        });
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      const { clientX, clientY } = event;
      if (lastPointer) {
        const dx = clientX - lastPointer.x;
        const dy = clientY - lastPointer.y;
        const dist = Math.hypot(dx, dy);
        const burst = Math.min(5, Math.max(2, Math.floor(dist / 8)));
        spawnParticles(clientX, clientY, burst, 1);
      } else {
        spawnParticles(clientX, clientY, 3, 1);
      }
      lastPointer = { x: clientX, y: clientY };
    };

    const handleMouseDown = (event: MouseEvent) => {
      spawnParticles(event.clientX, event.clientY, 16, 1.45);
    };

    const handlePreferenceChange = () => {
      if (mediaQuery.matches) {
        particles.length = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (!mediaQuery.matches && particles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }

          p.vx += (Math.random() - 0.5) * 0.14;
          p.vy -= 0.035;
          p.x += p.vx;
          p.y += p.vy;

          const progress = p.life / p.maxLife;
          const alpha = (1 - progress) * 0.9;
          const radius = Math.max(0.5, p.size * (1 - progress * 0.65));

          // Flicker from bright gold (#FDE047) -> fiery orange (#F97316) -> crimson (#EF4444)
          let r = 253;
          let g = 224;
          let b = 71;
          if (progress < 0.35) {
            const t = progress / 0.35;
            r = Math.round(253 + (249 - 253) * t);
            g = Math.round(224 + (115 - 224) * t);
            b = Math.round(71 + (22 - 71) * t);
          } else {
            const t = (progress - 0.35) / 0.65;
            r = Math.round(249 + (239 - 249) * t);
            g = Math.round(115 + (68 - 115) * t);
            b = Math.round(22 + (68 - 22) * t);
          }

          const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 2.2);
          gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
          gradient.addColorStop(0.45, `rgba(249, 115, 22, ${alpha * 0.55})`);
          gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    syncSize();
    window.addEventListener('resize', syncSize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    mediaQuery.addEventListener('change', handlePreferenceChange);
    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      mediaQuery.removeEventListener('change', handlePreferenceChange);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 print:hidden"
    />
  );
}
