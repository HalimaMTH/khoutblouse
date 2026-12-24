/* Comparaison native : souris, tactile et flèches du clavier. */
(function () {
  "use strict";
  class KBCompare extends HTMLElement {
    connectedCallback() {
      if (this._events) return;
      const input = this.querySelector(".compare-range");
      if (!input) return;
      this._events = new AbortController();
      const options = { signal: this._events.signal };
      const update = () => {
        const value = Math.max(0, Math.min(100, Number(input.value)));
        this.style.setProperty("--compare-at", value + "%");
        input.setAttribute(
          "aria-valuetext",
          `${this.dataset.before} ${value} %, ${this.dataset.after} ${100 - value} %`,
        );
      };
      input.addEventListener("input", update, options);
      this.addEventListener(
        "click",
        (event) => event.stopPropagation(),
        options,
      );
      this.addEventListener(
        "keydown",
        (event) => {
          if (event.target === input) event.stopPropagation();
        },
        options,
      );
      update();
    }
    disconnectedCallback() {
      if (this._events) this._events.abort();
      this._events = null;
    }
  }
  if (!customElements.get("kb-compare"))
    customElements.define("kb-compare", KBCompare);
})();
