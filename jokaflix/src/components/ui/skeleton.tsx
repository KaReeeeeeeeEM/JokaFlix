"use client";

import { cn } from "../../lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("dashboard-skeleton-shape", className)}
      {...props}
    />
  )
}

export { Skeleton }
