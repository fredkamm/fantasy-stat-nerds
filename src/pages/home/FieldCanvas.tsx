import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion, watchPlayback, watchReducedMotion } from "./useHomeMotion";

const HALF = 26.65;
const HASH = 3.08;
const CAM = 4.2;
const NEAR = 1.2;
const FAR = 150;
const YARD_NUMBERS = [10, 20, 30, 40, 50, 40, 30, 20, 10];
const FIELD_SPEED = 2;
const SCAN_SPEED = 1;
const PARALLAX_EASE = 0.01;
const PARALLAX_RANGE = { x: 12, y: 6 };

type FieldCanvasProps = {
  heroRef: RefObject<HTMLElement | null>;
  boardRef: RefObject<HTMLElement | null>;
  /** Multiplies focal length by 1 + this value. Stays 0 when motion is reduced. */
  dollyRef?: RefObject<number>;
};

function requestMotionPermission(): (() => Promise<string>) | null {
  if (!("DeviceOrientationEvent" in window)) return null;
  const ctor = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<string>;
  };
  if (typeof ctor.requestPermission !== "function") return null;
  const ask = ctor.requestPermission.bind(ctor);
  return () => ask();
}

export function FieldCanvas({ heroRef, boardRef, dollyRef }: FieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    const board = boardRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !hero || !context) return;

    let disposed = false;
    let frameId = 0;
    let looping = false;
    let heroVisible = false;
    let pageVisible = !document.hidden;
    let reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let removeInput = () => {};

    const project = (
      x: number,
      z: number,
      horizon: number,
      focal: number,
      camX: number,
    ) => {
      const center = width / 2;
      return [center + ((x - camX) * focal) / z, horizon + (CAM * focal) / z] as const;
    };

    const applyBoard = () => {
      if (!board) return;
      if (reduced) {
        board.style.transform = "";
        return;
      }
      board.style.transform = `perspective(1200px) rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 4).toFixed(2)}deg) translateY(${(-py * 4).toFixed(1)}px)`;
    };

    const paint = (time: number) => {
      if (width < 2 || height < 2) return;
      const seconds = time / 1000;
      if (!reduced) {
        px += (tx - px) * PARALLAX_EASE;
        py += (ty - py) * PARALLAX_EASE;
      } else {
        px = 0;
        py = 0;
      }
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
      const mobile = width < 700;
      const horizon = height * (mobile ? 0.47 : 0.34) - py * PARALLAX_RANGE.y;
      const dolly = reduced ? 0 : (dollyRef?.current ?? 0);
      const focalBase = mobile ? height * 0.5 : Math.max(height * 0.62, width * 0.38);
      const focal = focalBase * (1 + dolly);
      const camX = px * 3;
      const offset = reduced ? 0 : (seconds * FIELD_SPEED) % 10;
      const scanZ = reduced ? 30 : NEAR + ((seconds * SCAN_SPEED) % 170);

      const glow = context.createRadialGradient(
        width / 2 - px * PARALLAX_RANGE.x,
        horizon,
        0,
        width / 2 - px * PARALLAX_RANGE.x,
        horizon,
        width * 0.7,
      );
      glow.addColorStop(0, "rgba(69,199,184,0.22)");
      glow.addColorStop(1, "rgba(69,199,184,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      const groundY = horizon + (CAM * focal) / FAR;
      const ground = context.createLinearGradient(0, groundY, 0, height);
      ground.addColorStop(0, "rgba(14,40,40,0)");
      ground.addColorStop(0.25, "rgba(16,52,50,0.55)");
      ground.addColorStop(1, "rgba(10,30,32,0.9)");
      const [leftFar, farY] = project(-HALF, FAR, horizon, focal, camX);
      const [rightFar] = project(HALF, FAR, horizon, focal, camX);
      const [leftNear, nearY] = project(-HALF, NEAR, horizon, focal, camX);
      const [rightNear] = project(HALF, NEAR, horizon, focal, camX);
      context.fillStyle = ground;
      context.beginPath();
      context.moveTo(leftFar, farY);
      context.lineTo(rightFar, farY);
      context.lineTo(rightNear, nearY);
      context.lineTo(leftNear, nearY);
      context.fill();

      context.lineCap = "butt";
      for (let index = 0; index < 34; index += 1) {
        const z = index * 5 - offset + 5;
        if (z < NEAR || z > FAR) continue;
        const fade = (1 - z / FAR) ** 1.6;
        const near = Math.max(0, 1 - Math.abs(z - scanZ) / 9);
        const [start, y] = project(-HALF, z, horizon, focal, camX);
        const [end] = project(HALF, z, horizon, focal, camX);
        const major = Math.round(z + offset) % 10 === 0;
        const alpha = Math.min(1, (major ? 0.85 : 0.5) * fade + near * 0.8);
        context.strokeStyle = `rgba(${near > 0 ? "111,242,225" : "190,240,236"},${alpha})`;
        context.lineWidth =
          Math.max(0.6, (((major ? 1.6 : 1) * focal) / z) * 0.05) + near * 2;
        context.beginPath();
        context.moveTo(start, y);
        context.lineTo(end, y);
        context.stroke();
        if (!major || z <= 6 || z >= 90) continue;
        const spun = seconds * FIELD_SPEED;
        const yardIndex = ((Math.round(z + offset + (spun - (spun % 10))) / 10) | 0) % 9;
        const number = YARD_NUMBERS[yardIndex] ?? 50;
        const size = (2.2 * focal) / z;
        context.save();
        context.fillStyle = `rgba(190,240,236,${0.5 * fade + near * 0.5})`;
        context.font = `700 ${size}px "Space Grotesk", sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        for (const side of [-1, 1]) {
          const [nx, ny] = project(side * (HALF - 7), z + 1.4, horizon, focal, camX);
          context.save();
          context.translate(nx, ny);
          context.scale(1, Math.min(1, (CAM / z) * 1.6));
          context.fillText(String(number), 0, 0);
          context.restore();
        }
        context.restore();
      }

      context.lineCap = "round";
      for (let index = 0; index < 150; index += 1) {
        const z = index - (offset % 1) + 1;
        if (z < NEAR + 0.3 || z > FAR * 0.75) continue;
        const fade = (1 - z / (FAR * 0.75)) ** 1.8;
        const near = Math.max(0, 1 - Math.abs(z - scanZ) / 6);
        context.strokeStyle = `rgba(${near > 0 ? "111,242,225" : "190,240,236"},${0.6 * fade + near * 0.6})`;
        context.lineWidth = Math.max(0.5, (focal / z) * 0.04);
        for (const x of [-HASH, HASH, -(HALF - 0.6), HALF - 0.6]) {
          const [start, y] = project(x - 0.35, z, horizon, focal, camX);
          const [end] = project(x + 0.35, z, horizon, focal, camX);
          context.beginPath();
          context.moveTo(start, y);
          context.lineTo(end, y);
          context.stroke();
        }
      }

      for (const x of [-18, -9, 0, 9, 18]) {
        const [start, y1] = project(x, NEAR, horizon, focal, camX);
        const [end, y2] = project(x, FAR * 0.8, horizon, focal, camX);
        const grid = context.createLinearGradient(0, y1, 0, y2);
        grid.addColorStop(0, "rgba(69,199,184,0.22)");
        grid.addColorStop(1, "rgba(69,199,184,0)");
        context.strokeStyle = grid;
        context.lineWidth = 1;
        context.setLineDash([6, 10]);
        context.lineDashOffset = reduced ? 0 : -seconds * 40;
        context.beginPath();
        context.moveTo(start, y1);
        context.lineTo(end, y2);
        context.stroke();
      }
      context.setLineDash([]);

      for (const x of [-HALF, HALF]) {
        const [start, y1] = project(x, NEAR, horizon, focal, camX);
        const [end, y2] = project(x, FAR, horizon, focal, camX);
        const sideline = context.createLinearGradient(0, y1, 0, y2);
        sideline.addColorStop(0, "rgba(230,237,245,0.7)");
        sideline.addColorStop(1, "rgba(230,237,245,0)");
        context.strokeStyle = sideline;
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(start, y1);
        context.lineTo(end, y2);
        context.stroke();
      }

      if (!reduced && scanZ < FAR) {
        const [start, y] = project(-HALF * 1.6, scanZ, horizon, focal, camX);
        const [end] = project(HALF * 1.6, scanZ, horizon, focal, camX);
        const band = Math.max(2, (focal / scanZ) * 0.8);
        const sweep = context.createLinearGradient(0, y - band * 3, 0, y + band);
        sweep.addColorStop(0, "rgba(69,199,184,0)");
        sweep.addColorStop(0.75, `rgba(69,199,184,${0.3 * (1 - scanZ / FAR)})`);
        sweep.addColorStop(1, "rgba(111,242,225,0)");
        context.fillStyle = sweep;
        context.fillRect(
          Math.min(start, 0),
          y - band * 3,
          Math.max(end, width) - Math.min(start, 0),
          band * 4,
        );
      }

      applyBoard();
    };

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * pixelRatio));
      canvas.height = Math.max(1, Math.floor(height * pixelRatio));
    };

    const canRun = () => !disposed && !reduced && heroVisible && pageVisible;

    const stopLoop = () => {
      looping = false;
      cancelAnimationFrame(frameId);
    };

    const frame = (time: number) => {
      if (!canRun()) {
        looping = false;
        return;
      }
      paint(time);
      frameId = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (looping || !canRun()) return;
      looping = true;
      frameId = requestAnimationFrame(frame);
    };

    const detachInput = () => {
      removeInput();
      removeInput = () => {};
      tx = 0;
      ty = 0;
    };

    const onOrient = (event: DeviceOrientationEvent) => {
      if (event.gamma == null) return;
      tx = Math.max(-1, Math.min(1, event.gamma / 25));
      ty = Math.max(-1, Math.min(1, ((event.beta ?? 45) - 45) / 30));
    };

    const attachInput = () => {
      detachInput();
      if (reduced) return;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (!coarse) {
        const onPointer = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          if (event.clientX === 0 && event.clientY === 0) return;
          tx = (event.clientX / window.innerWidth - 0.5) * 2;
          ty = (event.clientY / window.innerHeight - 0.5) * 2;
        };
        window.addEventListener("pointermove", onPointer, { passive: true });
        removeInput = () => window.removeEventListener("pointermove", onPointer);
        return;
      }

      const ask = requestMotionPermission();
      if (!ask) {
        if (!("DeviceOrientationEvent" in window)) return;
        window.addEventListener("deviceorientation", onOrient);
        removeInput = () => window.removeEventListener("deviceorientation", onOrient);
        return;
      }

      const onClick = (event: MouseEvent) => {
        const target = event.target;
        if (target instanceof Element && target.closest("a, button, input, label"))
          return;
        hero.removeEventListener("click", onClick);
        void ask()
          .then((result) => {
            if (disposed || result !== "granted") return;
            window.addEventListener("deviceorientation", onOrient);
            removeInput = () => window.removeEventListener("deviceorientation", onOrient);
          })
          .catch(() => {
            // Denied or unsupported: keep the still field and say nothing.
          });
      };
      hero.addEventListener("click", onClick);
      removeInput = () => hero.removeEventListener("click", onClick);
    };

    const renderStatic = () => {
      tx = 0;
      ty = 0;
      px = 0;
      py = 0;
      paint(0);
    };

    resize();
    attachInput();
    if (reduced) renderStatic();

    const observer = new ResizeObserver(() => {
      resize();
      if (reduced) renderStatic();
      else if (!looping) paint(performance.now());
    });
    observer.observe(canvas);

    const stopPlayback = watchPlayback(hero, (active) => {
      heroVisible = active;
      pageVisible = !document.hidden;
      if (reduced) {
        renderStatic();
        return;
      }
      if (active) startLoop();
      else stopLoop();
    });

    const stopReduced = watchReducedMotion((next) => {
      reduced = next;
      if (next) {
        stopLoop();
        detachInput();
        renderStatic();
        return;
      }
      attachInput();
      startLoop();
    });

    void document.fonts.ready.then(() => {
      if (disposed) return;
      resize();
      if (reduced) renderStatic();
      else startLoop();
    });

    return () => {
      disposed = true;
      stopLoop();
      detachInput();
      observer.disconnect();
      stopPlayback();
      stopReduced();
      if (board) board.style.transform = "";
    };
  }, [boardRef, dollyRef, heroRef]);

  return <canvas ref={canvasRef} className="home-field" aria-hidden="true" />;
}
