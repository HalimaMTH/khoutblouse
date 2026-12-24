/* Collection : photo, informations et contrôles occupent des zones séparées. */
(function () {
  "use strict";
  class SwColourStage extends HTMLElement {
    connectedCallback() {
      if (this._events) return;
      this._events = new AbortController();
      const options = { signal: this._events.signal };
      this.items = Array.from(this.querySelectorAll(".sws-item"));
      this.panels = Array.from(this.querySelectorAll(".sws-panel"));
      this.dots = Array.from(this.querySelectorAll(".sws-dot"));
      this.count = this.querySelector(".sws-count");
      this.toastEl = this.querySelector(".sws-toast");
      this.index = 0;
      this.autoButton = this.querySelector(".sws-auto");
      this.autoButton.hidden = this.items.length < 2;
      if (!this.items.length) {
        this.count.textContent = "00 / 00";
        return;
      }
      this.items.forEach((item) => {
        const media = item.querySelector(".sws-media--floating");
        const button = item.querySelector(".sws-turn");
        button.addEventListener(
          "click",
          () => {
            const flipped = media.classList.toggle("is-flipped");
            button.textContent = flipped ? "Voir le devant" : "Voir le dos";
            button.setAttribute("aria-pressed", String(flipped));
            button.setAttribute(
              "aria-label",
              `${flipped ? "Voir le devant" : "Voir le dos"} de ${media.dataset.name}`,
            );
            media
              .querySelector(".sws-side--front")
              .setAttribute("aria-hidden", String(flipped));
            media
              .querySelector(".sws-side--back")
              .setAttribute("aria-hidden", String(!flipped));
          },
          options,
        );
      });
      this.dots.forEach((dot, index) => {
        dot.setAttribute("role", "tab");
        dot.addEventListener("click", () => this.go(index), options);
        dot.addEventListener(
          "keydown",
          (event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
              return;
            event.preventDefault();
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? this.items.length - 1
                  : this.index + (event.key === "ArrowRight" ? 1 : -1);
            this.go(next);
            this.dots[this.index].focus();
          },
          options,
        );
      });
      this.querySelector(".sws-prev").addEventListener(
        "click",
        () => this.go(this.index - 1),
        options,
      );
      this.querySelector(".sws-next").addEventListener(
        "click",
        () => this.go(this.index + 1),
        options,
      );
      this.panels.forEach((panel) => {
        const form = panel.querySelector(".sws-form");
        const input = form.querySelector(".sws-qinput");
        const clamp = (value) =>
          Math.max(1, Math.min(10, parseInt(value, 10) || 1));
        form.addEventListener(
          "submit",
          (event) => event.preventDefault(),
          options,
        );
        input.addEventListener(
          "change",
          () => {
            input.value = clamp(input.value);
          },
          options,
        );
        form.querySelector(".sws-qminus").addEventListener(
          "click",
          () => {
            input.value = clamp(Number(input.value) - 1);
          },
          options,
        );
        form.querySelector(".sws-qplus").addEventListener(
          "click",
          () => {
            input.value = clamp(Number(input.value) + 1);
          },
          options,
        );
        const button = form.querySelector(".sws-add");
        button.addEventListener(
          "click",
          () => {
            const size = form.querySelector(
              'input[type="radio"]:checked',
            ).value;
            const quantity = clamp(input.value);
            const pid = form.dataset.pid;
            if (!window.KB) return;
            window.KB.addToCart(pid, size, quantity, true);
            const label = button.dataset.label;
            button.textContent = button.dataset.done;
            setTimeout(() => {
              if (button.isConnected) button.textContent = label;
            }, 1600);
            this.toastEl.textContent = `${window.KB.nameOf(pid)} · ${size} × ${quantity} ajouté au panier`;
            this.toastEl.classList.add("on");
            clearTimeout(this.toastTimer);
            this.toastTimer = setTimeout(
              () => this.toastEl.classList.remove("on"),
              2800,
            );
          },
          options,
        );
      });
      this.setupAutoplay(options);
      this.go(0);
    }

    /* Défilement automatique : un seul minuteur, arrêté quand la collection
       est hors écran ou que le visiteur manipule les commandes d'achat. */
    setupAutoplay(options) {
      this.autoDelay = Math.max(0, Number(this.dataset.auto) || 0);
      this.reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
      if (this.autoPaused === undefined) {
        this.autoPaused = !this.autoDelay || this.reduceMotion.matches;
      }
      this.inView = false;
      this.holdUntil = 0;
      this.autoButton.addEventListener("click", () => {
        this.autoPaused = !this.autoPaused;
        if (!this.autoPaused) this.holdUntil = 0;
        this.scheduleAutoplay();
      }, options);

      // Les actions d'achat laissent le temps de choisir, puis le
      // défilement reprend tout seul après 12 s d'inactivité.
      const pauseForInteraction = () => {
        this.holdUntil = Date.now() + 12000;
        this.scheduleAutoplay();
      };
      const layout = this.querySelector(".sws-layout");
      layout.addEventListener("pointerdown", (event) => {
        if (event.target.closest("button, input, label")) pauseForInteraction();
      }, options);
      layout.addEventListener("input", pauseForInteraction, options);
      layout.addEventListener("focusin", pauseForInteraction, options);

      this.reduceMotion.addEventListener("change", (event) => {
        if (event.matches) this.autoPaused = true;
        this.scheduleAutoplay();
      }, options);
      document.addEventListener("visibilitychange", () => this.scheduleAutoplay(), options);

      this.autoObserver = new IntersectionObserver(([entry]) => {
        this.inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
        this.scheduleAutoplay();
      }, { threshold: [0, 0.15] });
      this.autoObserver.observe(this);
      this.scheduleAutoplay();
    }

    canAutoplay() {
      return this.autoDelay > 0 && this.items.length > 1 &&
        !this.autoPaused && this.inView &&
        !document.hidden && this.isConnected &&
        this.closest(".page")?.classList.contains("active");
    }

    scheduleAutoplay() {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
      if (!this.autoButton) return;
      const paused = this.autoPaused;
      this.autoButton.dataset.paused = String(paused);
      this.autoButton.title = paused ? "Reprendre le défilement" : "Mettre en pause";
      this.autoButton.setAttribute("aria-label", paused
        ? "Reprendre le défilement automatique"
        : "Mettre le défilement automatique en pause");
      this.querySelector(".sws-panels").setAttribute("aria-live", paused ? "polite" : "off");
      if (!this.canAutoplay()) return;
      this.autoTimer = setTimeout(() => {
        this.autoTimer = null;
        if (this.canAutoplay()) this.go(this.index + 1);
      }, Math.max(this.autoDelay, this.holdUntil - Date.now()));
    }

    go(index) {
      const n = this.items.length;
      if (!n) return;
      this.index = ((index % n) + n) % n;
      this.items.forEach((item, i) => {
        item.dataset.pos = i === this.index ? "0" : "hidden";
        item.inert = i !== this.index;
        const media = item.querySelector(".sws-media--floating");
        const button = item.querySelector(".sws-turn");
        media.classList.remove("is-flipped");
        button.textContent = "Voir le dos";
        button.setAttribute("aria-pressed", "false");
        button.setAttribute(
          "aria-label",
          `Voir le dos de ${media.dataset.name}`,
        );
        media
          .querySelector(".sws-side--front")
          .setAttribute("aria-hidden", "false");
        media
          .querySelector(".sws-side--back")
          .setAttribute("aria-hidden", "true");
        if (i === this.index) {
          media.querySelectorAll("img").forEach((image) => {
            image.loading = "eager";
          });
        }
      });
      this.panels.forEach((panel, i) => {
        panel.classList.toggle("is-on", i === this.index);
        panel.inert = i !== this.index;
      });
      this.dots.forEach((dot, i) => {
        dot.classList.toggle("is-on", i === this.index);
        dot.setAttribute("aria-selected", String(i === this.index));
        dot.tabIndex = i === this.index ? 0 : -1;
      });
      this.count.textContent =
        String(this.index + 1).padStart(2, "0") +
        " / " +
        String(n).padStart(2, "0");
      const current = this.items[this.index];
      this.style.setProperty("--c", current.dataset.colour);
      this.style.setProperty("--on", current.dataset.on);
      // Charger la photo suivante avant son apparition, sans modifier l'image.
      this.items[(this.index + 1) % n]
        .querySelectorAll(".sws-side--front img")
        .forEach((image) => { image.loading = "eager"; });
      this.scheduleAutoplay();
    }
    disconnectedCallback() {
      if (this._events) this._events.abort();
      this._events = null;
      clearTimeout(this.toastTimer);
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
      this.autoObserver?.disconnect();
      this.autoObserver = null;
    }
  }
  if (!customElements.get("sw-colour-stage"))
    customElements.define("sw-colour-stage", SwColourStage);
})();
