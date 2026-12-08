// Mark that JS is running, so the CSS reveal-on-scroll only hides content
// when it can actually reveal it again (no-JS users see everything).
document.documentElement.classList.add("js");

const menuPanel = document.getElementById("menuPanel");
const menuBackdrop = document.getElementById("menuBackdrop");

const menuTrigger = document.querySelector(".menu-button");
let menuPreviousFocus;
// CSS provides ordinary navigation if scripting is unavailable.
if (menuPanel) { menuPanel.inert = true; menuPanel.setAttribute("aria-hidden", "true"); }

function toggleMenu() {
  if (!menuPanel || !menuBackdrop) return;
  const isOpen = menuPanel.classList.toggle("is-open");

  menuBackdrop.classList.toggle("is-open", isOpen);
  menuPanel.setAttribute("aria-hidden", !isOpen);
  menuPanel.inert = !isOpen;
  menuTrigger?.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    menuPreviousFocus = document.activeElement;
    menuPanel.querySelector("button, a")?.focus();
  } else { menuPreviousFocus?.focus(); }
  document.body.classList.toggle("menu-open", isOpen);
}

document.addEventListener("keydown", function(event) {
  if (event.key === "Escape" && menuPanel && menuPanel.classList.contains("is-open")) {
    toggleMenu();
  }
});

// Content is visible by default, including when an observer fails.
document.querySelectorAll(".reveal").forEach(element => element.classList.add("is-visible"));
document.addEventListener("keydown", event => {
  if (event.key !== "Tab" || !menuPanel?.classList.contains("is-open")) return;
  const items = [...menuPanel.querySelectorAll("a[href], button")];
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
const copyContactButtons = document.querySelectorAll("[data-copy]");

copyContactButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;

    try {
      await navigator.clipboard.writeText(value);
      button.classList.add("copied");

      setTimeout(() => {
        button.classList.remove("copied");
      }, 1600);
    } catch (error) {
      console.error("Could not copy contact info:", error);
    }
  });
});

// Gracefully hide empty / broken placeholder images so the grey frame shows
const framedImages = document.querySelectorAll(".media-frame img, .collage-piece img");

framedImages.forEach((img) => {
  const markEmpty = () => img.classList.add("is-empty");

  if (img.complete && img.naturalWidth === 0) {
    markEmpty();
  }

  img.addEventListener("error", markEmpty);
});

// Lightbox: click any .zoomable image to view the full version
const zoomables = document.querySelectorAll(".zoomable");

if (zoomables.length) {
  const lightbox = document.createElement("div");
  lightbox.className = "lightbox";
  lightbox.setAttribute("aria-hidden", "true");
  lightbox.innerHTML =
    '<button class="lightbox-close" type="button" aria-label="Close">×</button>' +
    '<img alt="" />' +
    '<p class="lightbox-caption"></p>';
  document.body.appendChild(lightbox);

  const lightboxImage = lightbox.querySelector("img");
  const lightboxCaption = lightbox.querySelector(".lightbox-caption");
  const lightboxClose = lightbox.querySelector(".lightbox-close");

  function openLightbox(src, alt) {
    lightboxImage.src = src;
    lightboxImage.alt = alt || "";
    lightboxCaption.textContent = alt || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-open");
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
    lightboxImage.removeAttribute("src");
  }

  zoomables.forEach((item) => {
    item.addEventListener("click", () => {
      const img = item.querySelector("img") || item;
      const fullSrc = item.dataset.full || img.getAttribute("src");

      if (fullSrc) {
        openLightbox(fullSrc, img.getAttribute("alt"));
      }
    });
  });

  lightboxClose.addEventListener("click", closeLightbox);

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("is-open")) {
      closeLightbox();
    }
  });
}

// Hand off to the real destination with the browser's cross-document transition.
(() => {
  if (!menuPanel) return;
  const key = 'portfolio-menu-reveal';
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let selectedLink;
  let curtain;

  menuPanel.querySelector('.menu-links')?.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || reducedMotion.matches || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
    if (selectedLink) {
      event.preventDefault();
      return;
    }
    const target = new URL(link.href);
    if (target.origin !== location.origin || target.href === location.href) return;
    event.preventDefault();
    selectedLink = link;
    link.classList.add('is-lifting');
    setTimeout(() => expandTile(link, target), 90);
  });

  function expandTile(link, target) {
    const box = link.getBoundingClientRect();
    const percent = (coordinate, extent) => Math.max(0, Math.min(100, coordinate / extent * 100));
    const edges = [percent(box.top, innerHeight), percent(innerWidth - box.right, innerWidth),
      percent(innerHeight - box.bottom, innerHeight), percent(box.left, innerWidth)];
    const startClip = 'inset(' + edges.map(value => value + '%').join(' ') + ' round 10px)';
    const currentColor = getComputedStyle(link).backgroundColor;
    curtain = document.createElement('div');
    curtain.setAttribute('aria-hidden', 'true');
    Object.assign(curtain.style, {
      position: 'fixed', inset: '0', zIndex: '3000',
      backgroundColor: currentColor, clipPath: startClip
    });
    document.body.append(curtain);

    const finish = () => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ target: target.href, edges: [0, 0, 0, 0], time: Date.now() }));
      } catch {
        // Blocking browser storage does not prevent navigation.
      }
      location.assign(target.href);
    };
    if (typeof curtain.animate !== 'function') {
      finish();
      return;
    }
    curtain.animate([
      { clipPath: startClip, backgroundColor: currentColor },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', backgroundColor: '#050505' }
    ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' }).finished.then(finish, finish);
  }

  addEventListener('pagereveal', ({ viewTransition }) => {
    root.classList.remove('menu-arrival');
    root.style.removeProperty('--menu-reveal-clip');
    let pending;
    try {
      pending = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch {
      viewTransition?.skipTransition();
      return;
    }
    if (!viewTransition) return;
    if (pending?.target !== location.href || Date.now() - pending.time > 4000 || reducedMotion.matches ||
        pending.edges?.length !== 4 || !pending.edges.every(value => Number.isFinite(value) && value >= 0 && value <= 100)) {
      viewTransition.skipTransition();
      return;
    }
    root.style.setProperty('--menu-reveal-clip', 'inset(' + pending.edges.map(value => value + '%').join(' ') + ' round 10px)');
    root.classList.add('menu-arrival');
    document.querySelector('.hero')?.getAnimations({ subtree: true }).forEach(animation => {
      if (animation.animationName === 'heroIn' || animation.animationName === 'heroWipe') animation.finish();
    });
  });

  addEventListener('pageshow', () => {
    curtain?.remove();
    curtain = undefined;
    selectedLink?.classList.remove('is-lifting');
    selectedLink = undefined;
  });
})();

// Hold touch feedback long enough to register before following a page link.
(() => {
  const controls = 'a.button, button.button, a.work-card, a.contact-card, button.contact-card, a.zoomable, button.zoomable';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let touched;
  let leaving = false;

  document.addEventListener('pointerdown', event => {
    touched = event.pointerType === 'touch' ? event.target.closest(controls) : null;
  }, { passive: true });
  document.addEventListener('pointercancel', () => { touched = null; }, { passive: true });

  document.addEventListener('click', event => {
    const control = event.target.closest(controls);
    if (!control || control !== touched || !event.detail) return;
    touched = null;
    if (motion.matches || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        typeof control.animate !== 'function') return;
    const followsPage = control instanceof HTMLAnchorElement && control.href && !control.target && !control.hasAttribute('download') &&
      new URL(control.href).origin === location.origin && !control.getAttribute('href').startsWith('#');
    if (followsPage) {
      event.preventDefault();
      if (leaving) return;
      leaving = true;
    }
    let animation;
    try {
      animation = control.animate([
        { transform: 'translateY(3px) scale(.96)', filter: 'brightness(.82)', offset: 0 },
        { transform: 'translateY(3px) scale(.96)', filter: 'brightness(.82)', offset: .62 },
        { transform: 'none', filter: 'none' }
      ], { duration: 170, easing: 'ease-out' });
    } catch {
      if (followsPage) location.assign(control.href);
      return;
    }
    if (followsPage) animation.finished.then(() => location.assign(control.href), () => location.assign(control.href));
  });

  addEventListener('pageshow', () => { leaving = false; touched = null; });
})();
