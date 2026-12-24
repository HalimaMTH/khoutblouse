/* Persistance locale : un catalogue partagé par les écrans et les onglets de cette origine.
   IndexedDB conserve les photos sans la petite limite de localStorage. */
(function () {
  "use strict";
  let connection;
  function open() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open("khoutblouse-local-v1", 1);
        request.onupgradeneeded = () => {
          for (const name of ["products", "orders"]) {
            if (!request.result.objectStoreNames.contains(name))
              request.result.createObjectStore(name, { keyPath: "id" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () =>
          reject(new Error("Ferme les anciennes fenêtres de la boutique."));
      });
    }
    return connection;
  }
  async function transaction(store, mode, action) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () =>
        reject(
          tx.error ||
            request.error ||
            new Error("Stockage local indisponible."),
        );
    });
  }
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("khoutblouse-catalogue-v1")
      : null;
  function publish() {
    document.dispatchEvent(new Event("kb:data"));
    if (channel) channel.postMessage("refresh");
  }
  if (channel)
    channel.onmessage = () => document.dispatchEvent(new Event("kb:remote"));
  const remote = location.protocol !== "file:";
  async function request(op, data) {
    if (!remote) throw new Error("Ce service est disponible après publication sur Netlify.");
    let response;
    try {
      response = await fetch("/.netlify/functions/shop?op=" + encodeURIComponent(op), {
        method: data === undefined ? "GET" : "POST",
        credentials: "same-origin",
        cache: "no-store",
        ...(data === undefined ? {} : { headers: {"Content-Type":"application/json"}, body: JSON.stringify(data) }),
        signal: AbortSignal.timeout(25000)
      });
    } catch (_) {
      throw new Error("Le serveur est indisponible. Réessaie dans quelques instants.");
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !Object.keys(result).length) {
      const error = new Error(result.error || "Le service est indisponible.");
      error.status = response.status;
      throw error;
    }
    return result;
  }
  async function saveProduct(product) {
    if (!remote) return transaction("products","readwrite",(s)=>s.put(product));
    const payload = structuredClone(product);
    for (const key of ["photo","photoBack"]) {
      if (payload[key]?.src?.startsWith("data:image/"))
        payload[key] = await request("upload", {src:payload[key].src});
    }
    return request("product",payload);
  }
  window.KBStore = {
    remote,
    products: () => remote ? request("products").then(r=>r.products) : transaction("products","readonly",(s)=>s.getAll()),
    orders: () => remote ? request("orders").then(r=>r.orders) : Promise.resolve([]),
    saveProduct,
    session: () => request("session"),
    login: (user,password) => request("login",{user,password}),
    logout: () => request("logout",{}),
    placeOrder: (order) => request("order",order),
    retry: (requestId) => request("retry",{requestId}),
    publish
  };
})();
