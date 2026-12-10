/** Logo Fineoption : une étiquette de prix avec une coche. */
export function Logo({ tone = "lime" }: { tone?: "lime" | "green" }) {
  const fill = tone === "lime" ? "#e6f5c8" : "#00463c";
  const ink = tone === "lime" ? "#00463c" : "#ffffff";
  return (
    <svg viewBox="0 0 28 28" width="30" height="30" aria-hidden="true">
      <path d="M2 14 9.5 5H24a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9.5z" fill={fill} />
      <circle cx="10" cy="14" r="2" fill={ink} />
      <path d="M14.5 14.2l2.6 2.6 4.6-5.2" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 18.5s6.5-5.7 6.5-10.6a6.5 6.5 0 0 0-13 0c0 4.9 6.5 10.6 6.5 10.6z" fill="var(--bar)" />
      <circle cx="10" cy="7.9" r="2.4" fill="var(--alt)" />
    </svg>
  );
}

export function GlobeIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.6" fill="none" stroke="var(--bar)" strokeWidth="1.8" />
      <path
        d="M2.6 10h14.8M10 2.4c2.3 2.2 3.1 4.9 3.1 7.6s-.8 5.4-3.1 7.6c-2.3-2.2-3.1-4.9-3.1-7.6s.8-5.4 3.1-7.6z"
        fill="none"
        stroke="var(--bar)"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="2.5" y="4" width="15" height="13.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 8.5h15M6.5 2.5v3M13.5 2.5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function BookIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h11A1.5 1.5 0 0 1 17 6.5V8a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5V12a2 2 0 0 0 0-4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12.5 5.5v9" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.6 1.8" />
    </svg>
  );
}

export function StepAskIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <path d="M6 7h40a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H24l-11 9v-9H6a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z" fill="var(--bar)" />
      <path d="M13 18h26M13 26h16" stroke="var(--bg)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function StepCompareIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <rect x="3" y="8" width="28" height="8" rx="4" fill="var(--bar)" />
      <rect x="3" y="22" width="20" height="8" rx="4" fill="var(--bar2)" />
      <rect x="3" y="36" width="44" height="8" rx="4" fill="var(--bar2)" />
      <path d="M36 36h7a4 4 0 0 1 0 8h-7z" fill="var(--coral)" />
      <path d="M36 3v46" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function StepPlaceIcon() {
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <path d="M26 49s16-14 16-27A16 16 0 0 0 10 22c0 13 16 27 16 27z" fill="var(--bar)" />
      <circle cx="26" cy="22" r="6" fill="var(--bg)" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
