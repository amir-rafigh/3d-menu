"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./QeytranLanding.module.css";

export default function RestaurantTeaser() {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!reducedMotion.matches) {
      // Muted inline playback works on mobile; native controls remain available
      // when a browser or power-saving mode declines automatic playback.
      void player.play().catch(() => {});
    }
    const onMotionChange = () => { if (reducedMotion.matches) player.pause(); };
    reducedMotion.addEventListener("change", onMotionChange);
    return () => reducedMotion.removeEventListener("change", onMotionChange);
  }, []);

  return <section className={styles.teaser} aria-label="ویدئوی معرفی فضای رستوران">
    <video
      ref={video}
      className={styles.teaserVideo}
      width={1280}
      height={720}
      controls
      muted
      loop
      playsInline
      preload="metadata"
      poster="/brands/qeytran/restaurant-teaser-poster.webp"
      aria-label="تیزر نمایشی رستوران؛ برای شنیدن صدا از کنترل پخش استفاده کنید"
      onError={() => setFailed(true)}
    >
      <source src="/brands/qeytran/restaurant-teaser.mp4" type="video/mp4" />
      مرورگر شما پخش ویدئو را پشتیبانی نمی‌کند. <a href="/brands/qeytran/restaurant-teaser.mp4">دریافت ویدئو</a>
    </video>
    {failed && <p className={styles.teaserError} role="status">پخش ویدئو ممکن نشد. <a href="/brands/qeytran/restaurant-teaser.mp4">باز کردن فایل ویدئو</a></p>}
    <div className={styles.teaserCaption}><span>چند لحظه، حال‌وهوای میزبانی.</span><small>ویدئوی مرجع برای ارائهٔ دمو · تیزر رستوران صبا</small></div>
  </section>;
}
