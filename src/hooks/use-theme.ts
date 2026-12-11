import * as React from "react"

const KEY = "danzas_theme"
export type Theme = "light" | "dark"

function current(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

// El tema inicial lo aplica un script en index.html (evita el parpadeo);
// aqui solo se alterna y se persiste.
export function useTheme() {
  const [theme, setTheme] = React.useState<Theme>(current)
  const toggle = React.useCallback(() => {
    const next: Theme = current() === "dark" ? "light" : "dark"
    document.documentElement.classList.toggle("dark", next === "dark")
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* almacenamiento no disponible */
    }
    setTheme(next)
  }, [])
  return { theme, toggle }
}
