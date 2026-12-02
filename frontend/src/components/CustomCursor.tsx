import { useEffect, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

interface CustomCursorProps {
  enabled: boolean;
}

export function CustomCursor({ enabled }: CustomCursorProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isDesktopFinePointer, setIsDesktopFinePointer] = useState(false);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [textInput, setTextInput] = useState(false);
  const [pressed, setPressed] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const smoothX = useSpring(rawX, { stiffness: 450, damping: 34, mass: 0.35 });
  const smoothY = useSpring(rawY, { stiffness: 450, damping: 34, mass: 0.35 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(pointer: fine) and (hover: hover)");
    const update = () => setIsDesktopFinePointer(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const canUseCustomCursor = Boolean(
    enabled && isDesktopFinePointer && !prefersReducedMotion
  );

  // Sync html class so native system cursor is hidden strictly when custom cursor is visible
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (canUseCustomCursor && visible) {
      root.classList.add("custom-cursor-active");
    } else {
      root.classList.remove("custom-cursor-active");
    }
    return () => {
      root.classList.remove("custom-cursor-active");
    };
  }, [canUseCustomCursor, visible]);

  useEffect(() => {
    if (!canUseCustomCursor) {
      setVisible(false);
      setInteractive(false);
      setTextInput(false);
      setPressed(false);
      return;
    }

    let initialized = false;

    const handleMove = (e: MouseEvent) => {
      if (!initialized) {
        smoothX.jump(e.clientX);
        smoothY.jump(e.clientY);
        initialized = true;
      }
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const isInput = Boolean(
        target?.closest(
          'textarea, input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="range"])'
        )
      );
      const isClickable = Boolean(
        !isInput &&
          target?.closest(
            'a, button, select, label[for], [role="button"], [role="switch"], [data-cursor="interactive"]'
          )
      );
      setTextInput(isInput);
      setInteractive(isClickable);
    };

    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);
    document.addEventListener("mouseenter", handleEnter);
    window.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
      document.removeEventListener("mouseenter", handleEnter);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [canUseCustomCursor, rawX, rawY, smoothX, smoothY]);

  if (!canUseCustomCursor || !visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Outer ring */}
      <motion.div
        style={{ x: smoothX, y: smoothY }}
        animate={{
          opacity: textInput ? 0 : 1,
          scale: pressed ? 0.85 : interactive ? 1.55 : 1,
          borderColor: interactive ? "#F45B35" : "rgba(50, 21, 5, 0.35)",
          backgroundColor: interactive ? "rgba(244, 91, 53, 0.08)" : "transparent",
        }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="-ml-4 -mt-4 h-8 w-8 rounded-full border-[1.5px]"
      />

      {/* Center pointer dot or sleek caret over text inputs */}
      {textInput ? (
        <motion.div
          style={{ x: rawX, y: rawY }}
          animate={{ scaleY: pressed ? 0.8 : 1 }}
          transition={{ duration: 0.1 }}
          className="-ml-[1px] -mt-2.5 h-5 w-[2px] rounded-full bg-coral shadow-sm"
        />
      ) : (
        <motion.div
          style={{ x: rawX, y: rawY }}
          animate={{
            scale: pressed ? 0.7 : interactive ? 0.6 : 1,
            backgroundColor: interactive ? "#F45B35" : "#321505",
          }}
          transition={{ duration: 0.1 }}
          className="-ml-1 -mt-1 h-2 w-2 rounded-full"
        />
      )}
    </div>
  );
}
