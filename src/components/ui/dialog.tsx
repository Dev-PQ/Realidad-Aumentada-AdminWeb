import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { TriangleAlert, XIcon } from "lucide-react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { cn } from "@/lib/utils"

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal(props: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  guardUnsaved = true,
  onInteractOutside,
  onEscapeKeyDown,
  onInput,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  // false = no pedir confirmacion al cerrar (buscadores, visores)
  guardUnsaved?: boolean
}) {
  // Aviso de "cambios sin guardar": si el usuario escribio algo, cerrar con Esc,
  // clic afuera o la X pide confirmacion. El contenido se desmonta al cerrar,
  // asi que la marca se reinicia en cada apertura.
  const dirty = React.useRef(false)
  const [askClose, setAskClose] = React.useState(false)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  // false = cierre frenado hasta que el usuario responda en el modal de aviso
  const confirmClose = () => {
    if (!guardUnsaved || !dirty.current) return true
    setAskClose(true)
    return false
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-[50%] left-[50%] z-50 flex w-full max-w-lg translate-x-[-50%] translate-y-[-50%] flex-col overflow-hidden rounded-lg border bg-background p-0 shadow-lg duration-200 [&>form]:flex [&>form]:min-h-0 [&>form]:flex-1 [&>form]:flex-col [&>form>div:not([data-slot])]:min-h-0 [&>form>div:not([data-slot])]:flex-1 [&>form>div:not([data-slot])]:overflow-y-auto [&>form>div:not([data-slot])]:px-6 [&>div:not([data-slot])]:min-h-0 [&>div:not([data-slot])]:flex-1 [&>div:not([data-slot])]:overflow-y-auto [&>div:not([data-slot])]:px-6 [&>div:not([data-slot])]:py-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 max-h-[90vh]",
          className
        )}
        onInput={(e) => {
          dirty.current = true
          onInput?.(e)
        }}
        onInteractOutside={(e) => {
          if (!confirmClose()) e.preventDefault()
          else onInteractOutside?.(e)
        }}
        onEscapeKeyDown={(e) => {
          if (!confirmClose()) e.preventDefault()
          else onEscapeKeyDown?.(e)
        }}
        {...props}
      >
        {children}
        <DialogPrimitive.Close ref={closeRef} className="hidden" aria-hidden tabIndex={-1} />
        <ConfirmDialog
          open={askClose}
          onOpenChange={setAskClose}
          icon={TriangleAlert}
          title="Cambios sin guardar"
          description="Si cierras ahora se perderá lo que escribiste."
          cancelLabel="Seguir editando"
          confirmLabel="Cerrar sin guardar"
          destructive
          onConfirm={() => {
            dirty.current = false
            closeRef.current?.click()
          }}
        />
        {showCloseButton && (
          <DialogPrimitive.Close
            onClick={(e) => {
              if (!confirmClose()) e.preventDefault()
            }}
            className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
          >
            <XIcon className="size-4" />
            <span className="sr-only">Cerrar</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex shrink-0 flex-col gap-2 border-b bg-muted/30 px-6 py-4 pr-12 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex shrink-0 flex-col-reverse gap-2 border-t bg-muted/30 px-6 py-4 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
