export default function ChristmasTreeAccent() {
  return (
    <span className="seasonal-christmas-tree" aria-hidden="true">
      <svg viewBox="0 0 72 84" fill="none">
        <path d="m36 3 4.2 8.4 9.2 1.3-6.7 6.5 1.6 9.2-8.3-4.4-8.3 4.4 1.6-9.2-6.7-6.5 9.2-1.3L36 3Z" fill="#F7CB70" />
        <path d="m36 14-13 18h7L17 48h9L12 66h48L46 48h9L42 32h7L36 14Z" fill="url(#tree-green)" stroke="#B9E7C4" strokeOpacity=".72" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M22 40c8 6 19 6 28 0M17 56c10 7 27 7 38 0" stroke="#F5D47C" strokeWidth="2" strokeLinecap="round" />
        <path d="M32 66h8v11h-8z" fill="#9C5A35" />
        <circle cx="31" cy="34" r="2.6" fill="#F7CB70" />
        <circle cx="41" cy="44" r="2.8" fill="#E94B5A" />
        <circle cx="29" cy="51" r="2.5" fill="#8FD6FF" />
        <circle cx="45" cy="59" r="2.6" fill="#E94B5A" />
        <circle cx="34" cy="61" r="2.1" fill="#F7CB70" />
        <defs>
          <linearGradient id="tree-green" x1="36" x2="36" y1="14" y2="66" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4BC477" />
            <stop offset="1" stopColor="#12613B" />
          </linearGradient>
        </defs>
      </svg>
      <span className="seasonal-falling-snow">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}
