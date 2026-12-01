import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 24, children, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" {...props}>{children}</svg>;
}

export function BoxSelect(props: IconProps) {
  return <Icon {...props}><rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" /></Icon>;
}

export function Crosshair(props: IconProps) {
  return <Icon {...props}><circle cx="12" cy="12" r="8" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" /></Icon>;
}

export function Ruler(props: IconProps) {
  return <Icon {...props}><path d="m3 7 4-4a2 2 0 0 1 3 0l11 11a2 2 0 0 1 0 3l-4 4a2 2 0 0 1-3 0L3 10a2 2 0 0 1 0-3Zm4-2 3 3m0 0 2-2m-5 5 2-2m1 5 2-2m1 5 2-2m1 5 2-2" /></Icon>;
}

export function ArrowLeft(props: IconProps) {
  return <Icon {...props}><path d="m12 5-7 7 7 7M5 12h14" /></Icon>;
}

export function RotateCcw(props: IconProps) {
  return <Icon {...props}><path d="M3 10a9 9 0 1 1 2.6 8.4M3 4v6h6" /></Icon>;
}
