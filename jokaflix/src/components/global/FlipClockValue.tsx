import * as React from "react";

type FlipClockValueProps = {
  value: number | string;
  minDigits?: number;
  className?: string;
};

export function FlipClockValue({ value, minDigits = 2, className }: FlipClockValueProps) {
  const digits = String(value).padStart(minDigits, "0");

  return (
    <span className={`flip-clock-value${className ? ` ${className}` : ""}`} aria-hidden="true">
      {digits.split("").map((digit, index) => (
        <span className="flip-clock-digit" key={`${index}-${digit}`}>{digit}</span>
      ))}
    </span>
  );
}
