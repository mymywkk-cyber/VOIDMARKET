import { useRef, type PointerEvent, type ReactNode } from "react";

/**
 * Tilts its content in 3D toward the mouse. Touch screens have no hover, so there the
 * `tilt-3d` class sways gently on its own instead (see styles.css).
 */
export function Tilt3D({
  children,
  className = "",
  max = 12,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  return (
    <div className={`scene-3d ${className}`}>
      <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className="tilt-3d h-full">
        {children}
        <span aria-hidden="true" className="tilt-glare" />
      </div>
    </div>
  );
}
