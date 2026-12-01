import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BoxSelect } from "./icons";
import GarmarrodiPlan from "./garmarrodi-plan";
import RectangleLab from "./rectangle-lab";
import styles from "./rectangle-lab.module.css";

export const metadata: Metadata = {
  title: "نمایش نقشه‌های آسانسور | روبولیفت",
  description: "نمایش مستقل پلان پارامتریک آسانسور، ورودی تونلی و کنترل هندسی ابعاد.",
};

type Props = { searchParams: Promise<{ drawing?: string | string[] }> };

async function DrawingPage({ searchParams }: Props) {
  const isGarmarrodi = (await searchParams).drawing === "garmarrodi";
  return (
    <main className={styles.lab} dir="rtl" lang="fa">
      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.identity}>
            <BoxSelect size={22} />
            <span>طراحی آسانسور روبولیفت</span>
          </div>
          <span className={styles.badge}>نسخهٔ نمایشی</span>
        </header>
        <nav className={styles.navigation} aria-label="انتخاب نقشه">
          <Link href="/robolift" className={styles.navLink} aria-current={!isGarmarrodi ? "page" : undefined}>ترسیم با ابعاد</Link>
          <Link href="/robolift?drawing=garmarrodi" className={styles.navLink} aria-current={isGarmarrodi ? "page" : undefined}>
            <bdi dir="ltr">garmarrodi</bdi>
          </Link>
        </nav>
        {isGarmarrodi ? <GarmarrodiPlan /> : <RectangleLab />}
      </div>
    </main>
  );
}

export default function RoboliftDemoPage(props: Props) {
  return <Suspense fallback={<main className={styles.lab} lang="fa" dir="rtl"><p role="status">در حال آماده‌سازی نقشه…</p></main>}>
    <DrawingPage {...props} />
  </Suspense>;
}
