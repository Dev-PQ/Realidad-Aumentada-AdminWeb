
import { cn } from "@/lib/utils"

// Texto "con formato ligero" guardado como texto plano (lo lee tambien la app
// Flutter): viñetas (• ◦ - *), listas numeradas (1. 2.), separadores (--- o ───)
// y sangria con espacios. Parrafos = lineas.
type Item = { text: string; level: number; n?: string }
type Block =
  | { t: "p"; text: string }
  | { t: "hr" }
  | { t: "ul"; items: Item[] }
  | { t: "ol"; items: Item[] }

const BULLET = /^(\s*)([•◦▪‣\-–*])\s+(.*)$/
const NUMBER = /^(\s*)(\d+)[.)]\s+(.*)$/
const HR = /^\s*([-─—_*=]{3,})\s*$/

function parse(text: string): Block[] {
  const blocks: Block[] = []
  const push = (t: "ul" | "ol", item: Item) => {
    const last = blocks[blocks.length - 1]
    if (last && last.t === t) last.items.push(item)
    else blocks.push({ t, items: [item] })
  }
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue
    let m: RegExpMatchArray | null
    if (HR.test(raw)) blocks.push({ t: "hr" })
    else if ((m = raw.match(BULLET)))
      push("ul", { text: m[3], level: m[1].replace(/\t/g, "  ").length >= 2 || m[2] === "◦" ? 1 : 0 })
    else if ((m = raw.match(NUMBER)))
      push("ol", { text: m[3], n: m[2], level: m[1].replace(/\t/g, "  ").length >= 2 ? 1 : 0 })
    else blocks.push({ t: "p", text: raw.trim() })
  }
  return blocks
}

export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {parse(text).map((b, i) => {
        if (b.t === "hr") return <hr key={i} className="my-1 border-t border-dashed border-primary/30" />
        if (b.t === "p") return <p key={i}>{b.text}</p>
        return (
          <ul key={i} className="flex flex-col gap-1.5">
            {b.items.map((it, j) => (
              <li key={j} className={cn("flex gap-2.5", it.level > 0 && "ml-6")}>
                {b.t === "ol" ? (
                  <span className="min-w-5 shrink-0 font-semibold tabular-nums text-primary">{it.n}.</span>
                ) : (
                  <span
                    className={cn(
                      "mt-2 shrink-0 rounded-full",
                      it.level > 0
                        ? "size-1.5 border border-primary"
                        : "size-1.5 bg-gradient-to-br from-[#1470b0] to-[#339fdf]"
                    )}
                  />
                )}
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        )
      })}
    </div>
  )
}
