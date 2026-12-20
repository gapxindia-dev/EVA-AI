import React from "react";

type EvaLogoProps = { size?: number; wordmark?: boolean; className?: string };

export function EvaLogo({ size = 42, wordmark = false, className = "" }: EvaLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width={size} height={size} viewBox="0 0 100 64" fill="none" role="img" aria-label="EVA inclusive vision and hearing logo">
        <defs>
          <linearGradient id="eva-mark-gradient" x1="8" y1="8" x2="92" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#65E5F5"/><stop offset=".52" stopColor="#7C9BFF"/><stop offset="1" stopColor="#B28BFF"/>
          </linearGradient>
        </defs>
        <path d="M8 32C20 10 43 8 54 32C65 56 83 54 92 32" stroke="url(#eva-mark-gradient)" strokeWidth="6" strokeLinecap="round"/>
        <path d="M8 32C20 54 43 56 54 32C65 8 83 10 92 32" stroke="url(#eva-mark-gradient)" strokeWidth="6" strokeLinecap="round" opacity=".92"/>
        <circle cx="30" cy="32" r="7" fill="#E6FBFF"/><circle cx="30" cy="32" r="3.5" fill="#4CCFEA"/>
        <path d="M74 19C84 19 89 26 89 34C89 42 84 48 77 48" stroke="#B69BFF" strokeWidth="4" strokeLinecap="round"/>
        <path d="M62 27V37M67 22V42M72 29V35" stroke="#83E8F6" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
      {wordmark && <span className="font-semibold tracking-[.22em] text-current">EVA</span>}
    </span>
  );
}