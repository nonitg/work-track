let updateReady = false;

function reloadWhenHidden() {
  if (updateReady && document.hidden) location.reload();
}

function checkForUpdate() {
  if (document.hidden) return;
  navigator.serviceWorker.controller?.postMessage({ type: "check" });
}

export function startUpdates() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register("/sw.js");
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type !== "updated") return;
    updateReady = true;
    reloadWhenHidden();
  });
  document.addEventListener("visibilitychange", () => {
    checkForUpdate();
    reloadWhenHidden();
  });
}
