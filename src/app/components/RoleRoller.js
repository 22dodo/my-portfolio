"use client";
import { useEffect, useState } from "react";
import s from "./Home.module.css";

const ROLES = ["designer", "developer", "photographer", "tinkerer"];

export default function RoleRoller() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % ROLES.length), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={s.roller} aria-label={ROLES.join(", ")}>
      <span className={s.rollerTrack} style={{ transform: `translateY(${-i * 1.1}em)` }} aria-hidden="true">
        {ROLES.map((r) => <span key={r}>{r}</span>)}
      </span>
    </span>
  );
}
