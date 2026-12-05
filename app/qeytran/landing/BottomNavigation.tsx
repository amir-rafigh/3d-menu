"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./BottomNavigation.module.css";

type Section = "home" | "flavors" | "contact";
const icons = {
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z",
  flavors: "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M17 3v18M17 3c5 4 5 10 0 10",
  menu: "M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1ZM12 5v15M5 8h4M15 8h4M5 12h4M15 12h4",
  contact: "m7 3 3 5-2 2c1 3 3 5 6 6l2-2 5 3c0 3-2 5-5 4C8 19 3 14 2 7c0-3 2-5 5-4Z",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export default function BottomNavigation() {
  const [active, setActive] = useState<Section>("home");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = window.innerHeight * 0.35;
      const contact = document.getElementById("find-us");
      const flavors = document.getElementById("flavors");
      setActive(contact && contact.getBoundingClientRect().top <= marker ? "contact" : flavors && flavors.getBoundingClientRect().top <= marker ? "flavors" : "home");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <nav className={styles.bar} aria-label="دسترسی سریع قیطران" dir="rtl">
    <a href="#qeytran-top" aria-current={active === "home" ? "location" : undefined}><span className={styles.icon}><Icon name="home" /></span><span>خانه</span></a>
    <a href="#flavors" aria-current={active === "flavors" ? "location" : undefined}><span className={styles.icon}><Icon name="flavors" /></span><span>طعم‌ها</span></a>
    <Link href="/qeytran" className={styles.menu}><span className={styles.icon}><Icon name="menu" /></span><span>منوی غذا</span></Link>
    <a href="#find-us" aria-current={active === "contact" ? "location" : undefined}><span className={styles.icon}><Icon name="contact" /></span><span>تماس</span></a>
  </nav>;
}
