/* Catalogue de départ partagé par le navigateur et les fonctions Netlify. */
(function () {
  "use strict";
  const PRODUCTS = {
    pyjama: {
      id: "pyjama",
      name: "Pyjama de Bloc",
      sub: "Ensemble 2 pièces · col V",
      price: 199,
      old: 249,
      tag: "Best-seller",
      art: "pg-scrub",
      artBack: "pg-scrub-back",
      media: "m-pyjama",
      sizes: ["S", "M", "L", "XL"],
      desc: "Le pyjama de bloc opératoire revisité pour la maison : col V, manches courtes, poche poitrine et pantalon taille élastique. Coton doux, coupe droite qui ne serre pas.",
    },
    blousev: {
      id: "blousev",
      name: "Blouse Col V",
      sub: "Manches longues · fluide",
      price: 159,
      old: 199,
      tag: "Nouveau",
      art: "pg-blouse-v",
      artBack: "pg-blouse-v-back",
      media: "m-blouse-v",
      sizes: ["S", "M", "L", "XL"],
      desc: "Blouse col V à manches longues, tombé fluide et finitions propres. Se porte le jour comme la nuit.",
    },
    blouser: {
      id: "blouser",
      name: "Blouse Col Rond",
      sub: "Le basique de la maison",
      price: 149,
      old: 189,
      tag: "Essentiel",
      art: "pg-blouse-r",
      artBack: "pg-blouse-r-back",
      media: "m-blouse-r",
      sizes: ["S", "M", "L", "XL"],
      desc: "La blouse normale : col rond, boutonnage central, manches longues. Simple, solide, confortable — celle qu'on porte tous les jours.",
    },
  };
  // Les six concepts ajoutés conservent les prix provisoires du catalogue.
  const NEW_PRODUCTS = {
    signature: {
      id: "signature",
      name: "Blouse Asymétrique Signature",
      sub: "Blanc · fermeture latérale · manches longues",
      price: 219,
      tag: "Signature",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesA", panel: 0, trim: 7 },
      colour: "#e6d5ac",
      on: "#142845",
      word: "Signature",
      desc: "Blouse blanche à col officier, fermeture asymétrique et poches pratiques. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
    zippee: {
      id: "zippee",
      name: "Blouse Zippée",
      sub: "Blanc · col officier · demi-manches",
      price: 229,
      tag: "Nouveau",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesA", panel: 1, trim: 7 },
      colour: "#c3d8ea",
      on: "#142845",
      word: "Épure",
      desc: "Blouse blanche à fermeture zippée, col officier et demi-manches. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
    cachecoeur: {
      id: "cachecoeur",
      name: "Ensemble Cache-Cœur",
      sub: "Bleu ardoise · 2 pièces · coupe femme",
      price: 279,
      tag: "Nouveau",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesA", panel: 2, trim: 7 },
      colour: "#516b87",
      on: "#ffffff",
      word: "Ardoise",
      desc: "Ensemble médical deux pièces : haut à encolure croisée fixe et pantalon droit assorti. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
    polo: {
      id: "polo",
      name: "Ensemble Col Polo",
      sub: "Bleu marine · 2 pièces · coupe droite",
      price: 299,
      tag: "Nouveau",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesB", panel: 0, trim: 5 },
      colour: "#0a1a2f",
      on: "#ffffff",
      word: "Minuit",
      desc: "Ensemble médical deux pièces : haut à col polo boutonné et pantalon droit à taille élastique. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
    longue: {
      id: "longue",
      name: "Ensemble Tunique Longue",
      sub: "Bleu pétrole · 2 pièces · manches longues",
      price: 319,
      tag: "Nouveau",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesB", panel: 1, trim: 5 },
      colour: "#15565c",
      on: "#ffffff",
      word: "Pétrole",
      desc: "Ensemble médical deux pièces : tunique longue et ample à manches longues, avec pantalon droit assorti. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
    wideleg: {
      id: "wideleg",
      name: "Ensemble Wide Leg",
      sub: "Bordeaux · 2 pièces · pantalon ample",
      price: 329,
      tag: "Nouveau",
      media: "m-photo",
      sizes: ["S", "M", "L", "XL"],
      photo: { sheet: "stylesB", panel: 2, trim: 5 },
      colour: "#6c1b34",
      on: "#ffffff",
      word: "Grenat",
      desc: "Ensemble médical deux pièces : haut col V et pantalon à jambes droites plus amples. Prix provisoire ; coupe, tissu et disponibilité à confirmer.",
    },
  };
  Object.assign(PRODUCTS, NEW_PRODUCTS);
  Object.assign(PRODUCTS.pyjama, {
    photo: { sheet: "pyjamaPair", panel: 0, trim: 0 },
    photoBack: { sheet: "pyjamaPair", panel: 1, trim: 0 },
    colour: "#0a1a2f",
    on: "#ffffff",
    word: "Minuit",
    desc: "Ensemble médical deux pièces : haut col V à manches courtes et pantalon droit assorti. Matière et disponibilité à confirmer.",
  });
  Object.assign(PRODUCTS.blousev, {
    photo: { sheet: "blouseVPair", panel: 0, trim: 0 },
    photoBack: { sheet: "blouseVPair", panel: 1, trim: 0 },
    colour: "#e6d5ac",
    on: "#142845",
    word: "Sable",
    desc: "Blouse médicale blanche à col V et revers, manches longues et poches pratiques. Matière et disponibilité à confirmer.",
  });
  Object.assign(PRODUCTS.blouser, {
    photo: { sheet: "blouseRondPair", panel: 0, trim: 0 },
    photoBack: { sheet: "blouseRondPair", panel: 1, trim: 0 },
    colour: "#c3d8ea",
    on: "#142845",
    word: "Brume",
    desc: "Blouse médicale blanche à encolure ronde, boutonnage central et manches longues. Matière et disponibilité à confirmer.",
  });
  Object.values(NEW_PRODUCTS).forEach((p) => {
    p.photoBack = {
      ...p.photo,
      sheet: p.photo.sheet === "stylesA" ? "stylesABack" : "stylesBBack",
    };
  });
  const ORDER = ["pyjama", "blousev", "blouser", ...Object.keys(NEW_PRODUCTS)];
  // Le catalogue initial est immuable ; les modifications locales le complètent.
  for (const p of Object.values(PRODUCTS)) {
    p.category =
      p.id === "pyjama"
        ? "Pyjama de bloc"
        : p.name.startsWith("Ensemble")
          ? "Ensemble médical"
          : "Blouse";
    p.audience = p.id === "cachecoeur" ? "Femme" : "Mixte";
    p.published = true;
  }
  const catalogue = { products: PRODUCTS, order: ORDER };
  if (typeof module === "object" && module.exports) module.exports = catalogue;
  else window.KB_CATALOG = catalogue;
})();
