/* Application : produits, panier, navigation, formulaire et animations. */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (n) => Math.round(Number(n) * 100) / 100 + " DH";
  const escapeHTML = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const categories = ["Blouse", "Ensemble médical", "Pyjama de bloc"];
  const sizesAllowed = ["XS", "S", "M", "L", "XL", "XXL"];
  const themes = [
    "#0a1a2f",
    "#e6d5ac",
    "#c3d8ea",
    "#516b87",
    "#15565c",
    "#6c1b34",
  ];
  /* Coordonnées publiques : modifier assets/js/config.js pour toute la boutique. */
  const config = window.KB_CONFIG;
  function whatsappURL(message = "") {
    let number = String(config.whatsappNumber).replace(/\D/g, "");
    if (number.startsWith("0")) number = "212" + number.slice(1);
    if (!/^212[5-7]\d{8}$/.test(number)) throw new Error("Le numéro WhatsApp de la boutique est indisponible.");
    return "https://wa.me/" + number + (message ? "?text=" + encodeURIComponent(message) : "");
  }
  $("#copyrightYear").textContent = String(new Date().getFullYear());
  $("#footerDescription").textContent = config.footerDescription;
  $("#footerEmail").textContent = config.email;
  $("#footerEmail").href = "mailto:" + config.email;
  $("#footerReturns").textContent = config.returns;
  $("#footerDeliveryArea").textContent = config.deliveryArea;
  $("#footerDeliveryTime").textContent = config.deliveryTime;
  $("#footerPayment").textContent = config.payment;
  $("#footerCity").textContent = "Fait avec ♥ à " + config.city;
  $(".footer-github").textContent = config.githubUser;
  $(".footer-github").href = "https://github.com/" + encodeURIComponent(config.githubUser);
  try { $("#footerWhatsapp").href = whatsappURL(); }
  catch (_) { $("#footerWhatsapp").removeAttribute("href"); }

  /* ===================== PRODUITS ===================== */
  const PRODUCTS = structuredClone(window.KB_CATALOG.products);
  const ORDER = [...window.KB_CATALOG.order];
  const DEFAULT_PRODUCTS = structuredClone(PRODUCTS);
  const DEFAULT_ORDER = [...ORDER];
  const PRODUCT_IMAGES = {
    stylesA: {
      src: "assets/images/styles-a-cutout.png",
      columns: 3,
      transparent: true,
    },
    stylesB: {
      src: "assets/images/styles-b-cutout.png",
      columns: 3,
      transparent: true,
    },
    stylesABack: {
      src: "assets/images/styles-a-back-cutout.png",
      columns: 3,
      transparent: true,
    },
    stylesBBack: {
      src: "assets/images/styles-b-back-cutout.png",
      columns: 3,
      transparent: true,
    },
    pyjamaPair: {
      src: "assets/images/pyjama-pair.png",
      columns: 2,
      transparent: true,
    },
    blouseVPair: {
      src: "assets/images/blouse-v-pair.png",
      columns: 2,
      transparent: true,
    },
    blouseRondPair: {
      src: "assets/images/blouse-rond-pair.png",
      columns: 2,
      transparent: true,
    },
    lookFemme: { src: "assets/images/look-femme.png", columns: 2 },
    lookHomme: { src: "assets/images/look-homme.png", columns: 2 },
    lookScrubsFemme: { src: "assets/images/look-scrubs-femme.png", columns: 2 },
    lookScrubsHomme: { src: "assets/images/look-scrubs-homme.png", columns: 2 },
  };

  // Les cadrages CSS utilisent les mêmes pixels dans les cartes et les comparateurs.
  function photoHTML(photo, label, lazy = false) {
    if (photo.src) {
      return `<span class="product-photo product-photo--transparent product-photo--upload" role="img" aria-label="${escapeHTML(label)}"><img src="${escapeHTML(photo.src)}" alt="" loading="${lazy ? "lazy" : "eager"}" decoding="async"></span>`;
    }
    const sheet = PRODUCT_IMAGES[photo.sheet];
    const ratio = (1.5 / sheet.columns) * 0.96;
    const width = (sheet.columns / 0.96) * 100;
    const left = -(photo.panel / 0.96 + 0.02 / 0.96) * 100;
    return `<span class="product-photo${sheet.transparent ? " product-photo--transparent" : ""}" role="img" aria-label="${escapeHTML(label)}" style="--panel-ratio:${ratio};--sprite-width:${width}%;--sprite-left:${left}%;--photo-trim:${photo.trim || 0}%">
      <span class="product-photo-window"><img src="${sheet.src}" width="1536" height="1024" alt="" loading="${lazy ? "lazy" : "eager"}" decoding="async"></span>
    </span>`;
  }

  function comparisonHTML(
    front,
    back,
    name,
    lazy = false,
    labels = ["Devant", "Dos"],
  ) {
    return `<kb-compare class="kb-compare" style="--compare-at:50%" data-before="${labels[0]}" data-after="${labels[1]}">
      <span class="kb-compare-layer kb-compare-before">${photoHTML(front, name + " — " + labels[0], lazy)}</span>
      <span class="kb-compare-layer kb-compare-after">${photoHTML(back, name + " — " + labels[1], lazy)}</span>
      <span class="compare-label compare-label-before" aria-hidden="true">${labels[0]}</span>
      <span class="compare-label compare-label-after" aria-hidden="true">${labels[1]}</span>
      <span class="compare-divider" aria-hidden="true"><span class="compare-handle">‹ ›</span></span>
      <input class="compare-range" type="range" min="0" max="100" value="50" step="1" aria-label="Comparer ${labels[0]} et ${labels[1]} — ${escapeHTML(name)}">
    </kb-compare>`;
  }

  function productMedia(p, lazy = false, compare = false) {
    return compare
      ? comparisonHTML(p.photo, p.photoBack, p.name, lazy)
      : photoHTML(p.photo, p.name, lazy);
  }

  function oldPriceHTML(p) {
    return p.old ? `<s>${fmt(p.old)}</s>` : "";
  }

  /* ===================== CART ===================== */
  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem("kb_cart") || "[]") || [];
  } catch (e) {
    cart = [];
  }

  const saveCart = () => {
    try {
      localStorage.setItem("kb_cart", JSON.stringify(cart));
    } catch (_) {}
  };
  if (!Array.isArray(cart)) cart = [];
  function cleanCart() {
    cart = cart.filter(
      (row) =>
        row &&
        PRODUCTS[row.id]?.published &&
        PRODUCTS[row.id].sizes.includes(row.size) &&
        Number.isInteger(row.qty) &&
        row.qty > 0,
    );
    saveCart();
  }
  const cartCount = () => cart.reduce((a, i) => a + i.qty, 0);
  const cartTotal = () =>
    cart.reduce(
      (a, i) => a + i.qty * (PRODUCTS[i.id] ? PRODUCTS[i.id].price : 0),
      0,
    );

  function bumpBadge() {
    const el = $("#cartCount");
    el.textContent = cartCount();
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function addToCart(id, size, qty, silent) {
    const p = PRODUCTS[id];
    if (!p || !p.published || !p.sizes.includes(size)) return;
    qty = Math.max(1, parseInt(qty, 10) || 1);
    const row = cart.find((i) => i.id === id && i.size === size);
    if (row) row.qty = Math.min(20, row.qty + qty);
    else cart.push({ id, size, qty });
    saveCart();
    bumpBadge();
    if (!silent) toast(p.name + " · " + size + " ajouté au panier");
  }

  let toastT;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("on"), 2600);
  }

  /* ===================== RENDU DES CARTES PRODUIT ===================== */
  function cardHTML(p) {
    return `<article class="prod-card" data-open="${p.id}" tabindex="0" role="button" aria-label="${escapeHTML(p.name)}">
    <div class="prod-media ${p.media}">
      ${productMedia(p, true, true)}
      <span class="prod-tag">${escapeHTML(p.tag)}</span>
    </div>
    <div class="prod-body">
      <h3>${escapeHTML(p.name)}</h3>
      <p class="prod-sub">${escapeHTML(p.sub)}</p>
      <div class="prod-foot">
        <span class="prod-price">${fmt(p.price)} ${oldPriceHTML(p)}</span>
        <span class="prod-go">Voir →</span>
      </div>
    </div>
  </article>`;
  }
  const gridHTML = () =>
    ORDER.length
      ? ORDER.map((id) => cardHTML(PRODUCTS[id])).join("")
      : '<p class="catalog-empty">La collection sera bientôt disponible.</p>';
  function renderHeroSlides() {
    const holder = $("#heroSlides");
    holder.innerHTML = ORDER.map((id) => {
      const p = PRODUCTS[id];
      const lightGarment = p.category === "Blouse";
      const background = lightGarment ? "#142845" : (p.colour === "#6c1b34" ? "#e6d5ac" : "#c3d8ea");
      const ink = lightGarment ? "#ffffff" : "#0a1a2f";
      return `<button class="hero-slide" type="button" data-open-product="${id}" data-bg="${background}" data-ink="${ink}" aria-label="Découvrir ${escapeHTML(p.name)}" hidden>
        <span class="hero-slide-media">${photoHTML(p.photo,p.name,false)}</span>
        <span class="hero-slide-name">${escapeHTML(p.name)}</span>
      </button>`;
    }).join("") || '<p class="hero-slide-name">La collection arrive bientôt.</p>';
    $("#heroSlideDots").innerHTML = ORDER.map((id,i) => `<button type="button" data-hero-index="${i}" aria-label="${escapeHTML(PRODUCTS[id].name)}"></button>`).join("");
    const carousel = holder.closest("kb-hero-carousel");
    if (carousel.refresh) carousel.refresh();
  }
  renderHeroSlides();
  $("#homeGrid").innerHTML = gridHTML();
  $("#collectionGrid").innerHTML = gridHTML();

  /* ===================== COLLECTION : PHOTO ET TEXTE SÉPARÉS ===================== */
  function renderCollectionStage() {
    const stage = $("#sws-kb");
    if (!stage) return;
    const connected = Boolean(stage._events);
    if (connected) stage.disconnectedCallback();
    $(".sws-stage", stage).innerHTML = ORDER.map((id) => {
      const p = PRODUCTS[id];
      return `<article class="sws-item" data-product-id="${id}" data-colour="${p.colour}" data-on="${p.on}">
        <div class="sws-media sws-media--floating" data-name="${escapeHTML(p.name)}">
          <div class="sws-flipper">
            <div class="sws-side sws-side--front" aria-hidden="false">${photoHTML(p.photo, p.name + " — devant", true)}</div>
            <div class="sws-side sws-side--back" aria-hidden="true">${photoHTML(p.photoBack, p.name + " — dos", true)}</div>
          </div>
        </div>
        <button class="sws-turn" type="button" aria-pressed="false" aria-label="Voir le dos de ${escapeHTML(p.name)}">Voir le dos</button>
      </article>`;
    }).join("");
    $(".sws-picker", stage).innerHTML = ORDER.map(
      (id) =>
        `<button class="sws-dot" type="button" style="--dot:${PRODUCTS[id].colour}" aria-label="${escapeHTML(PRODUCTS[id].name)}"></button>`,
    ).join("");
    $(".sws-panels", stage).innerHTML = ORDER.map((id, index) => {
      const p = PRODUCTS[id];
      return `<div class="sws-panel" data-product-id="${id}">
        <span class="sws-num">${String(index + 1).padStart(2, "0")} / ${String(ORDER.length).padStart(2, "0")}</span>
        <h2 class="sws-name">${escapeHTML(p.name)}</h2>
        <p class="sws-note">${escapeHTML(p.sub)}</p>
        <p class="sws-price"><b>${fmt(p.price)}</b>${oldPriceHTML(p)}</p>
        <form class="sws-form" data-pid="${id}">
          <span class="sws-field-label">Choisis ta taille</span>
          <div class="sws-opts" role="radiogroup" aria-label="Taille de ${escapeHTML(p.name)}">
            ${p.sizes.map((size) => `<label class="sws-opt"><input type="radio" name="size-${id}" value="${size}" data-size="${size}" data-pid="${id}"${size === (p.sizes.includes("M") ? "M" : p.sizes[0]) ? " checked" : ""}><span>${size}</span></label>`).join("")}
          </div>
          <div class="sws-qty">
            <button class="sws-qminus" type="button" aria-label="Diminuer la quantité">−</button>
            <input class="sws-qinput" type="number" value="1" min="1" max="10" aria-label="Quantité de ${escapeHTML(p.name)}">
            <button class="sws-qplus" type="button" aria-label="Augmenter la quantité">+</button>
          </div>
          <button class="sws-add" type="button" data-label="Ajouter au panier" data-done="Ajouté ✓">Ajouter au panier</button>
          <button class="sws-link" type="button" data-open-product="${id}">Voir la fiche →</button>
        </form>
      </div>`;
    }).join("");
    $(".sws-head .eyebrow", stage).textContent =
      ORDER.length +
      (ORDER.length === 1 ? " modèle" : " modèles") +
      " · la collection";
    $(".sws-controls", stage).hidden = !ORDER.length;
    $(".sws-layout", stage).hidden = !ORDER.length;
    $(".sws-empty", stage).hidden = Boolean(ORDER.length);
    if (connected) stage.connectedCallback();
  }
  renderCollectionStage();

  /* ===================== AVANT / APRÈS SUR MODÈLE ===================== */
  $("#lookGrid").innerHTML = [
    {
      sheet: "lookFemme",
      title: "La blouse, version femme",
      desc: "Tenue quotidienne / avec la blouse blanche.",
      product: "blousev",
      link: "Découvrir la blouse →",
    },
    {
      sheet: "lookHomme",
      title: "La blouse, version homme",
      desc: "Tenue quotidienne / avec la blouse blanche.",
      product: "blousev",
      link: "Découvrir la blouse →",
    },
    {
      sheet: "lookScrubsFemme",
      title: "L’ensemble, version femme",
      desc: "Tenue quotidienne / haut et pantalon médicaux assortis.",
      product: null,
      link: "Voir les ensembles →",
    },
    {
      sheet: "lookScrubsHomme",
      title: "L’ensemble, version homme",
      desc: "Tenue quotidienne / haut et pantalon médicaux assortis.",
      product: null,
      link: "Voir les ensembles →",
    },
  ]
    .map(
      (look) => `<article class="look-card">
    <div class="look-media">${comparisonHTML({ sheet: look.sheet, panel: 0 }, { sheet: look.sheet, panel: 1 }, look.title, true, ["Avant", "Après"])}</div>
    <div class="look-body"><h3>${look.title}</h3><p>${look.desc}</p><button class="look-link" type="button" ${look.product ? `data-open-product="${look.product}"` : `data-nav="collection"`}>${look.link}</button></div>
  </article>`,
    )
    .join("");

  /* ===================== PDP ===================== */
  let pdpId = "pyjama",
    pdpSize = "M",
    pdpQty = 1;

  function renderPDP() {
    const p = PRODUCTS[pdpId];
    if (!p?.published) return;
    if (!p.sizes.includes(pdpSize)) pdpSize = p.sizes[0];
    const media = $("#pdpMedia");
    media.className = "pdp-media " + p.media;
    media.innerHTML = productMedia(p, false, true);
    $("#pdpTag").textContent = p.tag;
    $("#pdpName").textContent = p.name;
    $("#pdpSub").textContent = p.sub;
    $("#pdpDesc").textContent = p.desc;
    $("#pdpPrice").innerHTML = `<b>${fmt(p.price)}</b>${oldPriceHTML(p)}`;
    $("#pdpSizes").innerHTML = p.sizes
      .map(
        (s) =>
          `<button type="button" class="size-btn${s === pdpSize ? " on" : ""}" data-psize="${s}">${s}</button>`,
      )
      .join("");
    $("#pdpQty").textContent = pdpQty;
  }

  function openProduct(id) {
    if (!PRODUCTS[id]?.published) {
      navigateTo("collection");
      return;
    }
    pdpId = id;
    pdpSize = PRODUCTS[id].sizes.includes("M") ? "M" : PRODUCTS[id].sizes[0];
    pdpQty = 1;
    renderPDP();
    navigateTo("product");
  }

  /* ===================== PANIER ===================== */
  function renderCart() {
    const list = $("#cartItems");
    const empty = $("#cartEmpty");
    const layout = $("#cartLayout");

    if (!cart.length) {
      empty.hidden = false;
      layout.style.display = "none";
      list.innerHTML = "";
      return;
    }
    empty.hidden = true;
    layout.style.display = "";

    list.innerHTML = cart
      .map((row, i) => {
        const p = PRODUCTS[row.id];
        if (!p) return "";
        return `<div class="ci">
      <div class="ci-thumb ${p.media}">
        ${productMedia(p, true)}
      </div>
      <div class="ci-info">
        <h4>${escapeHTML(p.name)}</h4>
        <p>Taille ${row.size} · ${fmt(p.price)}</p>
      </div>
      <div class="ci-right">
        <span class="ci-price">${fmt(p.price * row.qty)}</span>
        <button class="ci-remove" type="button" data-remove="${i}">Retirer</button>
      </div>
    </div>`;
      })
      .join("");

    $("#cartSub").textContent = fmt(cartTotal());
    $("#cartTotal").textContent = fmt(cartTotal());
  }

  /* ===================== CHECKOUT ===================== */
  function renderCheckout() {
    const box = $("#coItems");
    if (!cart.length) {
      box.innerHTML =
        '<p style="font-size:13.5px;color:var(--navy-mute);margin:0">Ton panier est vide.</p>';
    } else {
      box.innerHTML = cart
        .map((row) => {
          const p = PRODUCTS[row.id];
          if (!p) return "";
          return `<div class="co-line"><span>${escapeHTML(p.name)} · ${row.size} × ${row.qty}</span><b>${fmt(p.price * row.qty)}</b></div>`;
        })
        .join("");
    }
    $("#coTotal").textContent = fmt(cartTotal());
  }

  function showReceivedOrder(ref) {
    $("#coLayout").hidden = true;
    const s = $("#checkoutSuccess");
    s.hidden = false;
    s.style.animation = "none";
    void s.offsetWidth;
    s.style.animation = "";
    $("#coRef").textContent = ref;
    window.scrollTo(0, 0);
  }
  function showOrderForm() {
    $("#coLayout").hidden = false;
    $("#coLayout").style.display = "";
    $("#checkoutSuccess").hidden = true;
  }

  /* ===================== NAVIGATION / TRANSITIONS ===================== */
  let transitioning = false;
  let pendingScroll = null;

  function jumpTop() {
    window.scrollTo(0, 0);
  }

  function scrollToEl(sel) {
    const el = document.querySelector(sel);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  function afterShow(page) {
    document.body.classList.toggle("page-stage", page === "collection");
    document.body.classList.toggle("checkout-active", page === "checkout");

    $$(".nav-link").forEach((a) => {
      const k = a.dataset.nav;
      a.classList.toggle(
        "active",
        k === page || (page === "product" && k === "collection"),
      );
    });

    if (page === "cart") renderCart();
    if (page === "checkout") {
      showOrderForm();
      renderCheckout();
    }
    if (page === "admin") document.dispatchEvent(new Event("kb:admin-open"));
    if (page === "product") renderPDP();

    const active = document.querySelector(`.page[data-page="${page}"]`);
    if (active) {
      $$(".kin-line", active).forEach((line) => {
        line.classList.remove("in");
        void line.offsetWidth;
        line.classList.add("in");
      });
      if (page === "home") runCounters(active);
    }
    observeReveals();
  }

  async function navigateTo(page) {
    if (transitioning) return;
    const cur = document.querySelector(".page.active");
    if (cur && cur.dataset.page === page) {
      jumpTop();
      return;
    }
    const next = document.querySelector(`.page[data-page="${page}"]`);
    if (!next) return;

    transitioning = true;
    document.body.classList.add("transitioning");

    const tr = $("#pageTransition");
    tr.classList.remove("exit", "instant");
    tr.classList.add("active");
    await sleep(700);

    if (cur) cur.classList.remove("active");
    next.classList.add("active");
    jumpTop();
    renderCart(); // garde les compteurs à jour
    afterShow(page);

    await sleep(70);
    tr.classList.remove("active");
    tr.classList.add("exit");
    await sleep(760);

    tr.classList.add("instant");
    tr.classList.remove("exit");
    void tr.offsetWidth;
    tr.classList.remove("instant");

    document.body.classList.remove("transitioning");
    transitioning = false;

    if (pendingScroll) {
      const sel = pendingScroll;
      pendingScroll = null;
      setTimeout(() => scrollToEl(sel), 60);
    }
  }

  function handleNav(key) {
    if (!key) return;
    if (key === "boutique") {
      pendingScroll = "#boutique";
      navigateTo("collection");
      return;
    }
    if (
      [
        "home",
        "collection",
        "about",
        "cart",
        "checkout",
        "product",
        "admin",
      ].includes(key)
    ) {
      navigateTo(key);
      return;
    }
    scrollToEl("#" + key);
  }

  /* ===================== OBSERVERS ===================== */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  function observeReveals() {
    $$("[data-reveal], .stagger").forEach((el) => {
      if (el.classList.contains("in")) return;
      io.observe(el);
    });
    // index de stagger
    $$(".stagger").forEach((parent) => {
      Array.from(parent.children).forEach((c, i) =>
        c.style.setProperty("--i", i),
      );
    });
  }

  /* ===================== KINETIC SPLIT ===================== */
  function splitKin() {
    $$(".kin-line").forEach((line) => {
      if (line.dataset.split) return;
      line.dataset.split = "1";
      const walk = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === 3) {
            const txt = child.textContent;
            if (!txt.trim()) {
              return;
            }
            const frag = document.createDocumentFragment();
            let i = 0;
            for (const ch of txt) {
              const s = document.createElement("span");
              s.className = "k-char";
              s.textContent = ch === " " ? "\u00A0" : ch;
              s.style.setProperty("--kd", (i * 0.028).toFixed(3) + "s");
              frag.appendChild(s);
              i++;
            }
            node.replaceChild(frag, child);
          } else if (
            child.nodeType === 1 &&
            !child.classList.contains("k-char")
          ) {
            walk(child);
          }
        });
      };
      walk(line);
    });
  }

  /* ===================== COMPTEURS ===================== */
  function runCounters(root) {
    $$("[data-count]", root || document).forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      const target = parseFloat(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || "";
      const dur = 1500,
        t0 = performance.now();
      (function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent =
          Math.round(target * e).toLocaleString("fr-FR") + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  /* ===================== HEADER / SCROLL ===================== */
  const header = $("#siteHeader");
  const progress = $("#scrollProgress");
  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 40);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    // parallax hero
    const glow = $("#heroGlow");
    if (glow) glow.style.transform = "translateY(" + y * 0.18 + "px)";
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ===================== TILT ===================== */
  $$("[data-tilt]").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${px * 9}deg) rotateX(${-py * 9}deg)`;
    });
    el.addEventListener("mouseleave", () => {
      el.style.transform = "";
    });
  });

  /* ===================== CLICK DELEGATE ===================== */
  document.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-nav]");
    if (nav) {
      e.preventDefault();
      handleNav(nav.dataset.nav);
      return;
    }

    const openP = e.target.closest("[data-open-product]");
    if (openP) {
      e.preventDefault();
      openProduct(openP.dataset.openProduct);
      return;
    }

    const card = e.target.closest("[data-open]");
    if (card) {
      openProduct(card.dataset.open);
      return;
    }

    const rm = e.target.closest("[data-remove]");
    if (rm) {
      const i = parseInt(rm.dataset.remove, 10);
      cart.splice(i, 1);
      saveCart();
      bumpBadge();
      renderCart();
      toast("Produit retiré");
      return;
    }

    const size = e.target.closest("[data-psize]");
    if (size) {
      pdpSize = size.dataset.psize;
      renderPDP();
      return;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const card = e.target.closest && e.target.closest("[data-open]");
      if (card) openProduct(card.dataset.open);
    }
  });

  /* ===================== PDP BUTTONS ===================== */
  $("#pdpMinus").addEventListener("click", () => {
    pdpQty = Math.max(1, pdpQty - 1);
    $("#pdpQty").textContent = pdpQty;
  });
  $("#pdpPlus").addEventListener("click", () => {
    pdpQty = Math.min(10, pdpQty + 1);
    $("#pdpQty").textContent = pdpQty;
  });
  $("#pdpAdd").addEventListener("click", () => {
    addToCart(pdpId, pdpSize, pdpQty, false);
  });

  /* ===================== CHECKOUT FORM ===================== */
  const coForm = $("#coForm");
  let pendingOrder = null;
  let sendingOrder = false;
  coForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sendingOrder) return;
    const name = $("#coName").value.trim();
    const phone = $("#coPhone").value.trim().replace(/\s+/g, "");
    const city = $("#coCity").value;
    const address = $("#coAddress").value.trim();
    const err = $("#coErr");
    let bad = null;
    $$(".field", coForm).forEach((f) => f.classList.remove("bad"));
    if (name.length < 3) {
      bad = $("#coName").closest(".field");
      err.textContent = "Écris ton nom complet.";
    } else if (!/^(?:0|\+212)[5-7]\d{8}$/.test(phone)) {
      bad = $("#coPhone").closest(".field");
      err.textContent = "Numéro de téléphone invalide (ex. 0612345678).";
    } else if (!city) {
      bad = $("#coCity").closest(".field");
      err.textContent = "Choisis ta ville.";
    } else if (address.length < 6) {
      bad = $("#coAddress").closest(".field");
      err.textContent = "Écris une adresse complète.";
    } else if (!cart.length) {
      err.textContent = "Ton panier est vide.";
      return;
    }
    if (bad) {
      bad.classList.add("bad");
      bad.querySelector("input,select").focus();
      return;
    }
    err.textContent = "";
    if (!window.KBStore.remote) {
      err.textContent = "Les commandes seront disponibles après publication et configuration du service.";
      return;
    }
    const payload = {
      name, phone, city, address, note: $("#coNote").value.trim(),
      website: $("#coWebsite").value,
      items: cart.map(row=>({id:row.id,size:row.size,qty:row.qty})),
      expectedTotal: cartTotal()
    };
    const fingerprint = JSON.stringify(payload);
    if (!pendingOrder || pendingOrder.fingerprint !== fingerprint)
      pendingOrder = {fingerprint, requestId:crypto.randomUUID()};
    const submit = coForm.querySelector("[type=submit]");
    sendingOrder = true;
    submit.disabled = true;
    submit.textContent = "Envoi en cours…";
    try {
      const receipt = await window.KBStore.placeOrder({...payload,requestId:pendingOrder.requestId});
      if (receipt.status !== "received" || !receipt.ref) throw Error("La demande n’a pas pu être confirmée.");
      pendingOrder = null;
      cart = [];
      saveCart();
      bumpBadge();
      renderCart();
      renderCheckout();
      coForm.reset();
      showReceivedOrder(receipt.ref);
      window.KBStore.publish();
    } catch (error) {
      err.textContent = error.message;
      if (error.status === 409) {
        try { await reloadCatalog(); } catch (_) {}
      }
    } finally {
      sendingOrder = false;
      submit.disabled = false;
      submit.textContent = "Confirmer la commande";
    }
  });

  /* ===================== PRELOADER ===================== */
  (function preloader() {
    const brand = $("#preBrand");
    const word = "khout blouse";
    brand.innerHTML = word
      .split("")
      .map((ch, i) => {
        if (ch === " ") return '<span style="width:8px"> </span>';
        const italic = i > 5;
        return `<${italic ? "i" : "span"} style="--i:${i};${italic ? "font-style:italic;font-weight:500;" : ""}">${ch}</${italic ? "i" : "span"}>`;
      })
      .join("");
    setTimeout(() => {
      $("#preloader").classList.add("done");
      setTimeout(() => {
        $("#preloader").style.display = "none";
      }, 900);
    }, 1450);
  })();

  /* ===================== CATALOGUE DYNAMIQUE ===================== */
  function validPhoto(photo) {
    if (window.KBStore.remote && typeof photo?.src === "string" &&
      /^\/\.netlify\/functions\/shop\?op=image&key=[0-9a-f-]{36}$/.test(photo.src))
      return {src:photo.src};
    if (
      photo &&
      typeof photo.src === "string" &&
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.src) &&
      photo.src.length < 12000000
    )
      return { src: photo.src };
    if (
      photo &&
      Object.hasOwn(PRODUCT_IMAGES, photo.sheet) &&
      Number.isInteger(photo.panel) &&
      photo.panel >= 0 &&
      photo.panel < PRODUCT_IMAGES[photo.sheet].columns
    )
      return {
        sheet: photo.sheet,
        panel: photo.panel,
        trim: Math.max(0, Math.min(10, Number(photo.trim) || 0)),
      };
    throw new Error("Les deux photos sont nécessaires.");
  }
  function validateProduct(raw) {
    const name = String(raw.name || "")
      .trim()
      .slice(0, 100);
    const desc = String(raw.desc || "")
      .trim()
      .slice(0, 800);
    const price = Number(raw.price);
    const sizes = sizesAllowed.filter((size) => raw.sizes?.includes(size));
    if (
      !/^[a-z0-9-]{1,80}$/.test(raw.id) ||
      !name ||
      !desc ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 100000 ||
      !sizes.length
    )
      throw new Error(
        "Vérifie le nom, le prix, la description et les tailles.",
      );
    const colour = themes.includes(raw.colour) ? raw.colour : themes[0];
    const category = categories.includes(raw.category)
      ? raw.category
      : categories[0];
    const audience = ["Femme", "Homme", "Mixte"].includes(raw.audience)
      ? raw.audience
      : "Mixte";
    const old = Number(raw.old);
    return {
      id: raw.id,
      name,
      desc,
      price: Math.round(price * 100) / 100,
      old:
        Number.isFinite(old) && old > price && old <= 100000
          ? Math.round(old * 100) / 100
          : null,
      sub: String(raw.sub || category + " · " + audience).slice(0, 140),
      tag: String(raw.tag || "Nouveau").slice(0, 32),
      media: ["m-pyjama", "m-blouse-v", "m-blouse-r"].includes(raw.media)
        ? raw.media
        : "m-photo",
      category,
      audience,
      sizes,
      colour,
      published: raw.published !== false,
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : 0,
      on: ["#e6d5ac", "#c3d8ea"].includes(colour) ? "#142845" : "#ffffff",
      photo: validPhoto(raw.photo),
      photoBack: validPhoto(raw.photoBack),
    };
  }

  async function reloadCatalog() {
    const edits = await window.KBStore.products();
    const next = window.KBStore.remote ? Object.create(null) : structuredClone(DEFAULT_PRODUCTS);
    for (const edit of edits) {
      if (edit.deleted) {
        delete next[edit.id];
        continue;
      }
      try {
        const validated = validateProduct(edit);
        next[validated.id] = validated;
      } catch (_) {}
    }
    for (const id of Object.keys(PRODUCTS)) delete PRODUCTS[id];
    Object.assign(PRODUCTS, next);
    ORDER.splice(
      0,
      ORDER.length,
      ...[
        ...DEFAULT_ORDER,
        ...Object.keys(next)
          .filter((id) => !DEFAULT_ORDER.includes(id))
          .sort((a, b) => (next[a].createdAt || 0) - (next[b].createdAt || 0)),
      ]
        .filter((id) => PRODUCTS[id]?.published)
        .sort((a, b) => {
          const best = (id) => PRODUCTS[id].tag === "Best-seller";
          const rank = Number(best(b)) - Number(best(a));
          if (rank) return rank;
          // Les nouveaux best-sellers précèdent les anciens. Les autres
          // articles gardent l'ordre historique du catalogue.
          if (best(a) && best(b)) {
            return (PRODUCTS[b].createdAt || 0) - (PRODUCTS[a].createdAt || 0);
          }
          return 0;
        }),
    );
    $("#homeGrid").innerHTML = gridHTML();
    $("#collectionGrid").innerHTML = gridHTML();
    $("#catalogueSummary").textContent =
      ORDER.length +
      (ORDER.length === 1 ? " modèle" : " modèles") +
      " · tailles selon les articles.";
    renderCollectionStage();
    renderHeroSlides();
    cleanCart();
    bumpBadge();
    renderCart();
    renderCheckout();
    if (!PRODUCTS[pdpId]?.published) {
      pdpId = ORDER[0] || "";
      if ($(".page.active")?.dataset.page === "product")
        navigateTo("collection");
    }
    renderPDP();
    observeReveals();
  }

  /* ===================== INIT ===================== */
  splitKin();
  bumpBadge();
  renderCart();
  renderPDP();
  observeReveals();
  afterShow("home");
  onScroll();
  window.KB = {
    addToCart,
    cartCount,
    fmt,
    openProduct,
    navigateTo,
    nameOf: (id) => (PRODUCTS[id] ? PRODUCTS[id].name : id),
    listProducts: () =>
      structuredClone(
        Object.values(PRODUCTS).sort(
          (a, b) => (a.createdAt || 0) - (b.createdAt || 0),
        ),
      ),
    thumbnail: (id, back = false) => {
      const p = PRODUCTS[id];
      return p ? photoHTML(back ? p.photoBack : p.photo, p.name, false) : "";
    },
    reloadCatalog,
    categories,
    sizesAllowed,
    themes,
    escapeHTML,
    async saveProduct(raw) {
      const product = validateProduct(raw);
      await window.KBStore.saveProduct(product);
      await reloadCatalog();
      window.KBStore.publish();
    },
    async removeProduct(id) {
      if (!PRODUCTS[id]) return;
      await window.KBStore.saveProduct({ id, deleted: true });
      await reloadCatalog();
      window.KBStore.publish();
    },
  };

  window.KB.ready = reloadCatalog()
    .then(() => true)
    .catch(() => false);
  document.addEventListener("kb:remote", async () => {
    try {
      await reloadCatalog();
      document.dispatchEvent(new Event("kb:data"));
    } catch (_) {}
  });

  /* filet de sécurité */
  window.addEventListener("error", () => {
    document.body.classList.remove("transitioning");
  });
})();
