import { useEffect, useRef } from "react";

/**
 * 听写态波形粒子（44×44 canvas，品牌色）。
 * 参数参考行为：环形粒子网格随音量起伏，颜色取主题 --color-brand。
 */
export function DictationParticles({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 44;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    const rootStyle = getComputedStyle(document.documentElement);
    // Quin Work logo 的群青蓝（品牌 token 缺失时回退到 logo 原色 #2743d9）。
    const brand = rootStyle.getPropertyValue("--color-quin-brand").trim() || "#2743d9";
    const brandBright =
      rootStyle.getPropertyValue("--color-quin-brand-bright").trim() || "#5a6ff0";
    const particles: { angle: number; radius: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 18; i += 1) {
      particles.push({
        angle: (i / 18) * Math.PI * 2,
        radius: 8 + (i % 4) * 2.4,
        speed: 1.2 + (i % 5) * 0.35,
        phase: i * 0.7,
      });
    }
    let start = performance.now();
    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = brand;
      for (const particle of particles) {
        const wobble = Math.sin(t * particle.speed * Math.PI + particle.phase) * 2.6;
        const x = size / 2 + Math.cos(particle.angle + t * 0.6) * (particle.radius + wobble);
        const y = size / 2 + Math.sin(particle.angle + t * 0.6) * (particle.radius + wobble);
        const alpha = 0.35 + 0.55 * ((Math.sin(t * 2.2 + particle.phase) + 1) / 2);
        ctx.fillStyle = alpha > 0.72 ? brandBright : brand;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (active) frameRef.current = requestAnimationFrame(render);
    };
    if (active) frameRef.current = requestAnimationFrame(render);
    else render(performance.now());
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      start = 0;
    };
  }, [active]);

  return <canvas ref={canvasRef} className="size-11 shrink-0" aria-hidden="true" />;
}
