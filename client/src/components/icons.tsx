// Segni usati sia nei pulsanti in basso sia nella chat.
import type { ReactNode } from "react";

export function Icon({ children, className = "h-6 w-6" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}
export const HeartIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 7 5.5 5 8 5c1.7 0 3.2.9 4 2.2C12.8 5.9 14.3 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.7-3.5 6.9-8.5 10.9Z" />
  </Icon>
);
export const MoonIcon = ({ className }: { className?: string }) => (
  <Icon className={className}><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" /></Icon>
);
/** Spazzola morbida: la cura del pelo è una azione di chi gioca, non una animazione autonoma. */
export const BrushIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M14.5 3.5 20.5 9.5 12 18 6 12Z" />
    <path d="m6 12-2.5 2.5a2.1 2.1 0 0 0 3 3L9 15M8.5 13.5l2 2M11 11l2 2M13.5 8.5l2 2" />
    <path d="M4.5 18.5 3 21M7 19l-.8 2M9.5 18l.2 2" />
  </Icon>
);
