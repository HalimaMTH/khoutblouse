/* Diaporama de l'accueil : photos du catalogue réel, sans duplication fixe. */
(function () {
  "use strict";
  class HeroCarousel extends HTMLElement {
    connectedCallback() {
      if (this.events) return;
      this.events = new AbortController();
      const options = { signal: this.events.signal };
      this.index = 0;
      this.visible = false;
      this.delay = Number(this.dataset.delay) || 4500;
      this.motion = matchMedia("(prefers-reduced-motion: reduce)");
      this.paused = this.motion.matches;
      this.addEventListener("click", (e) => {
        if (e.target.closest("[data-hero-auto]")) {
          this.paused = !this.paused; this.schedule(); return;
        }
        if (e.target.closest("[data-hero-prev]")) this.go(this.index - 1);
        if (e.target.closest("[data-hero-next]")) this.go(this.index + 1);
        const dot = e.target.closest("[data-hero-index]");
        if (dot) this.go(Number(dot.dataset.heroIndex));
      }, options);
      this.addEventListener("focusin", (event) => {
        if (!event.target.closest("[data-hero-auto]") && event.target.matches(":focus-visible")) {
          this.paused = true; this.schedule();
        }
      }, options);
      this.motion.addEventListener("change", (e) => {
        if (e.matches) this.paused = true;
        this.schedule();
      }, options);
      document.addEventListener("visibilitychange", () => this.schedule(), options);
      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.schedule();
      });
      this.observer.observe(this);
      this.refresh();
    }
    refresh() {
      this.slides = [...this.querySelectorAll(".hero-slide")];
      this.dots = [...this.querySelectorAll("[data-hero-index]")];
      this.querySelector(".hero-slide-controls").hidden = this.slides.length < 2;
      this.go(0);
    }
    go(index) {
      if (!this.slides?.length) { this.schedule(); return; }
      const n = this.slides.length;
      this.index = ((index % n) + n) % n;
      this.slides.forEach((slide, i) => {
        slide.hidden = i !== this.index;
        slide.inert = i !== this.index;
      });
      this.dots.forEach((dot, i) => {
        dot.classList.toggle("on", i === this.index);
        dot.setAttribute("aria-current", i === this.index ? "true" : "false");
      });
      const slide = this.slides[this.index];
      this.closest(".hero-card").style.setProperty("--hero-panel", slide.dataset.bg);
      this.closest(".hero-card").style.setProperty("--hero-ink", slide.dataset.ink);
      this.slides[(this.index + 1) % n].querySelectorAll("img").forEach(img => img.loading = "eager");
      this.schedule();
    }
    schedule() {
      clearTimeout(this.timer);
      this.timer = null;
      const button = this.querySelector("[data-hero-auto]");
      button.dataset.paused = String(this.paused);
      button.setAttribute("aria-label", this.paused ? "Reprendre le défilement" : "Mettre le défilement en pause");
      if (!this.paused && this.visible && this.slides?.length > 1 && !document.hidden && this.closest(".page")?.classList.contains("active")) {
        this.timer = setTimeout(() => this.go(this.index + 1), this.delay);
      }
    }
    disconnectedCallback() {
      this.events?.abort();
      this.events = null;
      this.observer?.disconnect();
      clearTimeout(this.timer);
    }
  }
  customElements.define("kb-hero-carousel", HeroCarousel);
})();
