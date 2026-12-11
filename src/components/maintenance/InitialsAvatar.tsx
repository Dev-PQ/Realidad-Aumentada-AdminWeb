import { cn } from "@/lib/utils"

export function InitialsAvatar({ label, className }: { label: string; className?: string }) {
  const initial = label.trim().charAt(0).toUpperCase() || "?"
  return (
    <div
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary",
        className
      )}
    >
      {initial}
    </div>
  )
}
