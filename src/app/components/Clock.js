"use client";
import { useEffect, useState } from "react";

// Live local time in Sydney, e.g. "Sydney 14:32 AEDT".
export default function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: "short" });
    const tick = () => setT(f.format(new Date()).replace(/\s?GMT\+\d+/, (m) => m));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>Sydney {t || "--:--"}</span>;
}
