"use client";

/**
 * AnimateBox.dev — Text Scramble (React)
 * https://animatebox.dev
 *
 * Decode-style character scramble on scroll / hover. Client component.
 * © AnimateBox.dev — free / licensed use per product terms.
 */

import { useEffect, useMemo, useRef } from "react";
import { createTextScramble } from "./text-scramble.js";
import "./TextScramble.css";

function resolveCopy(text, children) {
  if (typeof text === "string") return text;
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) {
    return children
      .map((child) =>
        typeof child === "string" || typeof child === "number"
          ? String(child)
          : ""
      )
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  }
  return "";
}

/**
 * @param {{
 *   children?: import("react").ReactNode,
 *   text?: string,
 *   duration?: number,
 *   hoverDuration?: number,
 *   chars?: string,
 *   start?: string,
 *   once?: boolean,
 *   replayOnHover?: boolean,
 *   rumble?: number,
 *   color?: string,
 *   mutedColor?: string,
 *   background?: string,
 *   className?: string,
 *   as?: keyof HTMLElementTagNameMap,
 * }} props
 */
export function TextScramble({
  children,
  text,
  duration = 1.2,
  hoverDuration = 0.9,
  chars,
  start = "top 90%",
  once = true,
  replayOnHover = true,
  rumble = 0.28,
  color,
  mutedColor,
  background,
  className = "",
  as: Tag = "span",
}) {
  const rootRef = useRef(null);
  const copy = useMemo(() => resolveCopy(text, children), [text, children]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !copy) return undefined;

    const instance = createTextScramble(root, {
      text: copy,
      duration,
      hoverDuration,
      chars,
      start,
      once,
      replayOnHover,
      rumble,
      color,
      mutedColor,
      background,
    });

    return () => instance.destroy();
  }, [
    copy,
    duration,
    hoverDuration,
    chars,
    start,
    once,
    replayOnHover,
    rumble,
    color,
    mutedColor,
    background,
  ]);

  return (
    <Tag
      ref={rootRef}
      className={`ab-text-scramble ${className}`.trim()}
      data-animatebox="text-scramble"
      data-ab-brand="AnimateBox.dev"
    >
      {copy}
    </Tag>
  );
}

export default TextScramble;
