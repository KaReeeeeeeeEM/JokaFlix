"use client";

import { cn } from "../../lib/utils"
import { Ripple } from "./ripple";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      role="status"
      aria-label="Loading"
      className={cn("ripple-loader-placeholder", className)}
      {...props}
    >
      <Ripple />
    </div>
  )
}

export { Skeleton }
