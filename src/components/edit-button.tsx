import { Pencil } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function EditButton({ className, title, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={title ?? "Editar"}
      className={cn("size-10 text-primary hover:bg-primary/10 hover:text-primary", className)}
      {...props}
    >
      <Pencil className="size-5" />
    </Button>
  )
}
