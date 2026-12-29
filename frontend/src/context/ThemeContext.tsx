"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Theme = "dark" | "light";

const ThemeContext = createContext<{
  theme: Theme;
  toggleTheme: () => void;
}>({ theme: "dark", toggleTheme: () => undefined });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [ready, setReady] = useState(false);

  // The inline script in layout.tsx sets data-theme before first paint.
  // Sync React state from the DOM without overriding it on mount.
  useEffect(() => {
    const domTheme = document.documentElement.dataset.theme;
    const saved = window.localStorage.getItem("bus-jatra-theme");
    const next: Theme =
      domTheme === "light" || domTheme === "dark"
        ? domTheme
        : saved === "light" || saved === "dark"
          ? saved
          : window.matchMedia("(prefers-color-scheme: light)").matches
            ? "light"
            : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("bus-jatra-theme", theme);
  }, [theme, ready]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
