const VERSION_CACHE = "cantine-v3";
const RESSOURCES = ["/manifest.json", "/icons/cantine.svg", "/etudiant/tickets"];

self.addEventListener("install", (evenement) => {
  evenement.waitUntil(
    caches.open(VERSION_CACHE).then((cache) => cache.addAll(RESSOURCES))
  );
});

self.addEventListener("message", (evenement) => {
  if (evenement.data && evenement.data.type === "ACTIVER_MAJ") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches.keys().then((cles) =>
      Promise.all(
        cles.filter((cle) => cle !== VERSION_CACHE).map((cle) => caches.delete(cle))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  const url = new URL(requete.url);
  if (
    requete.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/version.json"
  ) {
    return;
  }
  if (requete.mode === "navigate" && url.pathname === "/etudiant/tickets") {
    evenement.respondWith(
      fetch(requete)
        .then((reponse) => {
          const copie = reponse.clone();
          caches.open(VERSION_CACHE).then((stockage) =>
            stockage.put("/etudiant/tickets", copie)
          );
          return reponse;
        })
        .catch(async () => (await caches.match("/etudiant/tickets")) || Response.error())
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    return;
  }
  if (RESSOURCES.includes(url.pathname)) {
    evenement.respondWith(
      caches.match(requete).then(
        (cache) =>
          cache ||
          fetch(requete).then((reponse) => {
            const copie = reponse.clone();
            caches.open(VERSION_CACHE).then((stockage) => stockage.put(requete, copie));
            return reponse;
          })
      )
    );
  }
});
