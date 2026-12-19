import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/confirm-dialog"

export function ConfirmDeleteButton({
  description,
  onConfirm,
}: {
  description: string
  onConfirm: () => void
}) {
  return (
    <ConfirmDialog
      icon={Trash2}
      title="¿Eliminar?"
      description={description}
      confirmLabel="Eliminar"
      destructive
      onConfirm={onConfirm}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Eliminar"
          className="size-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-5" />
        </Button>
      }
    />
  )
}
