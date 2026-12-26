/** Registra la PWA solo nella build di production; nel dev Vite non interferisce con HMR. */
export function registerPwa(): void {
  if (!import.meta.env.PROD || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const register = () => {
    const url = new URL("./sw.js", document.baseURI);
    void navigator.serviceWorker.register(url, { scope: "./" }).catch(() => {
      /* Se il browser blocca i service worker il gioco resta utilizzabile online. */
    });
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
