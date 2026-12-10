/**
 * Runtime for the theme: Lenis smooth scroll (the original's settings, from theme.config), the small Webflow UI
 * behaviours the template uses (navbar, Lottie icons, dropdown, tabs, slider, forms, video lightbox) and the
 * interaction engines that replay the original Webflow interaction data (ix2.ts, ix3.ts).
 * Written for this theme by Flowmance; no Webflow code is shipped.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initIx2, lotties } from "./ix2";
import { initIx3 } from "./ix3";

const root = document.documentElement;
const pageId = root.dataset.wfPage || "";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const data = JSON.parse(document.getElementById("ix-data")?.textContent || '{"ix2":{"events":{},"actionLists":{}},"ix3":{"interactions":[],"timelines":[]}}');

/** Run after the page has loaded and painted (keeps heavy work off the first paint). */
function afterFirstPaint(fn: () => void, extra = 0) {
  const go = () => {
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: object) => void }).requestIdleCallback;
    setTimeout(() => (idle ? idle(fn, { timeout: 1500 }) : fn()), extra);
  };
  if (document.readyState === "complete") go();
  else addEventListener("load", go, { once: true });
}

/* ---------- Videos: load and play only near the screen ---------- */
const videos = document.querySelectorAll<HTMLVideoElement>("video[data-autoplay]");
if (videos.length) {
  const vio = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      }
    },
    { rootMargin: "50% 0px" },
  );
  afterFirstPaint(() => videos.forEach((v) => vio.observe(v)), Number(root.dataset.videoDelay || 0));
}

/* ---------- Large CSS backgrounds load one screen ahead; anything left loads once the page is idle ---------- */
import("../data/lazy-bg.json").then(({ default: lb }) => {
  if (!lb.selector) return;
  const show = (el: Element) => el.classList.add("mono-bg");
  const rest = [...document.querySelectorAll<HTMLElement>(lb.selector)].filter((el) => !el.classList.contains("mono-bg"));
  const isShown = (el: HTMLElement) => !el.checkVisibility || el.checkVisibility({ opacityProperty: true });
  const hidden = rest.filter((el) => !isShown(el) || (lb.exclude && el.closest(lb.exclude)));
  const lio = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (show(e.target), lio.unobserve(e.target))), { rootMargin: "100% 0px" });
  rest.filter((el) => !hidden.includes(el)).forEach((el) => lio.observe(el));
  let done = false;
  const loadHidden = () => {
    if (done) return;
    done = true;
    hidden.forEach((el, i) => setTimeout(() => show(el), i * 150));
  };
  ["pointerover", "touchstart", "keydown", "scroll"].forEach((t) => addEventListener(t, loadHidden, { once: true, passive: true }));
  afterFirstPaint(loadHidden, 4000);
});

/* ---------- Lottie (data-animation-type="lottie"): the player loads after first paint, only where used ---------- */
const lottieEls = document.querySelectorAll<HTMLElement>('[data-animation-type="lottie"]');
if (lottieEls.length) {
  const loadLottie = () =>
    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      lottieEls.forEach((el) => {
        const anim = lottie.loadAnimation({
          container: el,
          renderer: "svg",
          loop: el.dataset.loop === "1",
          autoplay: el.dataset.autoplay === "1",
          path: el.dataset.src,
        });
        anim.addEventListener("DOMLoaded", () => {
          lotties.set(el, { goToAndStop: (f, isFrame) => anim.goToAndStop(f, isFrame), totalFrames: anim.totalFrames });
          const init = el.dataset.ix2InitialState;
          if (init && el.dataset.autoplay !== "1") anim.goToAndStop((Number(init) / 100) * anim.totalFrames, true);
        });
      });
    });
  afterFirstPaint(loadLottie);
}

/* ---------- Navbar (.w-nav): Webflow's collapsed menu, same timing, easing, overlay and keyboard rules ---------- */
const TRAM_EASE: Record<string, string> = {
  linear: "linear", ease: "ease", "ease-in": "ease-in", "ease-out": "ease-out", "ease-in-out": "ease-in-out",
  "ease-in-quad": "cubic-bezier(0.550, 0.085, 0.680, 0.530)", "ease-in-cubic": "cubic-bezier(0.550, 0.055, 0.675, 0.190)",
  "ease-in-quart": "cubic-bezier(0.895, 0.030, 0.685, 0.220)", "ease-in-quint": "cubic-bezier(0.755, 0.050, 0.855, 0.060)",
  "ease-in-sine": "cubic-bezier(0.470, 0.000, 0.745, 0.715)", "ease-in-expo": "cubic-bezier(0.950, 0.050, 0.795, 0.035)",
  "ease-in-circ": "cubic-bezier(0.600, 0.040, 0.980, 0.335)", "ease-in-back": "cubic-bezier(0.600, -0.280, 0.735, 0.045)",
  "ease-out-quad": "cubic-bezier(0.250, 0.460, 0.450, 0.940)", "ease-out-cubic": "cubic-bezier(0.215, 0.610, 0.355, 1.000)",
  "ease-out-quart": "cubic-bezier(0.165, 0.840, 0.440, 1.000)", "ease-out-quint": "cubic-bezier(0.230, 1.000, 0.320, 1.000)",
  "ease-out-sine": "cubic-bezier(0.390, 0.575, 0.565, 1.000)", "ease-out-expo": "cubic-bezier(0.190, 1.000, 0.220, 1.000)",
  "ease-out-circ": "cubic-bezier(0.075, 0.820, 0.165, 1.000)", "ease-out-back": "cubic-bezier(0.175, 0.885, 0.320, 1.275)",
  "ease-in-out-quad": "cubic-bezier(0.455, 0.030, 0.515, 0.955)", "ease-in-out-cubic": "cubic-bezier(0.645, 0.045, 0.355, 1.000)",
  "ease-in-out-quart": "cubic-bezier(0.770, 0.000, 0.175, 1.000)", "ease-in-out-quint": "cubic-bezier(0.860, 0.000, 0.070, 1.000)",
  "ease-in-out-sine": "cubic-bezier(0.445, 0.050, 0.550, 0.950)", "ease-in-out-expo": "cubic-bezier(1.000, 0.000, 0.000, 1.000)",
  "ease-in-out-circ": "cubic-bezier(0.785, 0.135, 0.150, 0.860)", "ease-in-out-back": "cubic-bezier(0.680, -0.550, 0.265, 1.550)",
};
const outerH = (el: HTMLElement) => { const cs = getComputedStyle(el); return el.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); };
const outerW = (el: HTMLElement) => { const cs = getComputedStyle(el); return el.offsetWidth + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight); };
/** jQuery's .height(): the content box (no padding or border). */
const innerH = (el: HTMLElement) => { const cs = getComputedStyle(el); return el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); };
document.querySelectorAll<HTMLElement>(".w-nav").forEach((nav, n) => {
  const menu = nav.querySelector<HTMLElement>(".w-nav-menu");
  const button = nav.querySelector<HTMLElement>(".w-nav-button");
  if (!menu || !button) return;
  const links = menu.querySelectorAll<HTMLElement>(".w-nav-link");
  // Webflow's open-state classes (its CSS stacks the links when they are set)
  const navDd: [string, string][] = [[".w-dropdown", "w--nav-dropdown-open"], [".w-dropdown-toggle", "w--nav-dropdown-toggle-open"], [".w-dropdown-list", "w--nav-dropdown-list-open"]];
  const anim = nav.dataset.animation || "default";
  const over = /^over/.test(anim);
  const dir = /left$/.test(anim) ? -1 : 1;
  const duration = nav.dataset.duration != null ? Number(nav.dataset.duration) : 400;
  const e1 = TRAM_EASE[nav.dataset.easing || "ease"] || "ease";
  const e2 = TRAM_EASE[nav.dataset.easing2 || "ease"] || "ease";
  const instant = anim === "none" || duration <= 0 || reduceMotion;
  const overlay = document.createElement("div");
  overlay.className = "w-nav-overlay";
  overlay.setAttribute("data-wf-ignore", "");
  overlay.id = `w-nav-overlay-${n}`;
  nav.appendChild(overlay);
  const parent = menu.parentElement!;
  let prev: Element | null = null;
  let open = false;
  let timer = 0;
  if (!button.getAttribute("aria-label")) button.setAttribute("aria-label", "menu");
  button.setAttribute("role", "button");
  button.setAttribute("tabindex", "0");
  button.setAttribute("aria-controls", overlay.id);
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  const height = () => {
    let h = nav.dataset.docHeight ? document.documentElement.scrollHeight : document.body.offsetHeight;
    if (over) menu.style.height = h + "px";
    else if (getComputedStyle(nav).position !== "fixed") h -= outerH(nav);
    overlay.style.height = h + "px";
    return h;
  };
  const cleanup = () => {
    menu.style.height = "";
    menu.style.transition = "";
    menu.style.transform = "translateX(0px) translateY(0px)";
    menu.removeAttribute("data-nav-menu-open");
    links.forEach((l) => l.classList.remove("w--nav-link-open"));
    navDd.forEach(([sel, c]) => menu.querySelectorAll(sel).forEach((x) => x.classList.remove(c)));
    if (overlay.children.length) {
      if (prev && prev.parentElement === parent) prev.after(menu);
      else parent.prepend(menu);
      overlay.setAttribute("style", "");
      overlay.style.display = "none";
    }
    button.setAttribute("aria-expanded", "false");
  };
  const show = () => {
    if (open) return;
    open = true;
    clearTimeout(timer);
    menu.setAttribute("data-nav-menu-open", "");
    links.forEach((l) => l.classList.add("w--nav-link-open"));
    navDd.forEach(([sel, c]) => menu.querySelectorAll(sel).forEach((x) => x.classList.add(c)));
    button.classList.add("w--open");
    height();
    // measured where the menu sits now (0 when its wrapper is hidden on small screens), like Webflow
    const mh = outerH(menu), mw = outerW(menu), nh = innerH(nav);
    nav.dispatchEvent(new CustomEvent("w-nav-open"));
    prev = menu.previousElementSibling;
    overlay.style.display = "block";
    overlay.appendChild(menu);
    if (instant) { button.setAttribute("aria-expanded", "true"); return; }
    menu.style.transition = "none";
    menu.style.transform = over ? `translateX(${dir * mw}px)` : `translateY(${-(nh + mh)}px)`;
    if (over) overlay.style.width = mw + "px";
    void menu.offsetWidth;
    menu.style.transition = `transform ${duration}ms ${e1}`;
    menu.style.transform = "translateX(0px) translateY(0px)";
    timer = window.setTimeout(() => button.setAttribute("aria-expanded", "true"), duration);
  };
  const hide = (now = false) => {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    button.classList.remove("w--open");
    nav.dispatchEvent(new CustomEvent("w-nav-close"));
    if (now || instant) return cleanup();
    const mh = outerH(menu), mw = outerW(menu), nh = innerH(nav);
    menu.style.transition = `transform ${duration}ms ${e2}`;
    menu.style.transform = over ? `translateX(${mw * dir}px)` : `translateY(${-(nh + mh)}px)`;
    timer = window.setTimeout(cleanup, duration);
  };
  const toggle = () => (open ? hide() : show());
  button.addEventListener("click", toggle);
  button.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
    else if (e.key === "Escape") { e.preventDefault(); hide(); }
  });
  nav.addEventListener("keydown", (e) => { if (open && e.key === "Escape") { hide(); button.focus(); } });
  menu.addEventListener("click", (e) => {
    const a = (e.target as Element).closest("a");
    if (a && (a.getAttribute("href") || "").startsWith("#") && open) hide();
  });
  document.addEventListener("click", (e) => {
    if (!open) return;
    const t = e.target as Element;
    if (button.contains(t)) return;
    if (!t.closest(".w-nav-menu")) hide();
  });
  addEventListener("resize", () => {
    const collapsed = getComputedStyle(button).display !== "none";
    if (open && !collapsed) hide(true);
    else if (open) height();
  });
});

/* ---------- Dropdowns (.w-dropdown) ---------- */
document.querySelectorAll<HTMLElement>(".w-dropdown").forEach((dd) => {
  const toggle = dd.querySelector<HTMLElement>(".w-dropdown-toggle");
  const list = dd.querySelector<HTMLElement>(".w-dropdown-list");
  if (!toggle || !list) return;
  const hover = dd.dataset.hover === "true";
  const set = (open: boolean) => {
    if (open === toggle.classList.contains("w--open")) return;
    toggle.classList.toggle("w--open", open);
    list.classList.toggle("w--open", open);
    toggle.setAttribute("aria-expanded", String(open));
    dd.dispatchEvent(new CustomEvent(open ? "w-dropdown-open" : "w-dropdown-close"));
  };
  toggle.addEventListener("click", (e) => {
    e.preventDefault();
    set(!toggle.classList.contains("w--open"));
  });
  if (hover) {
    dd.addEventListener("mouseenter", () => set(true));
    dd.addEventListener("mouseleave", () => set(false));
  }
  document.addEventListener("click", (e) => { if (!dd.contains(e.target as Node)) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
});

/* ---------- Tabs (.w-tabs) ---------- */
document.querySelectorAll<HTMLElement>(".w-tabs").forEach((tabs) => {
  const links = [...tabs.querySelectorAll<HTMLElement>(".w-tab-link")];
  const panes = [...tabs.querySelectorAll<HTMLElement>(".w-tab-pane")];
  const fadeIn = Number(tabs.dataset.durationIn ?? 300), fadeOut = Number(tabs.dataset.durationOut ?? 100);
  const select = (name: string) => {
    links.forEach((l) => {
      const on = l.dataset.wTab === name;
      if (l.classList.contains("w--current") && !on) l.dispatchEvent(new CustomEvent("w-tab-inactive"));
      l.classList.toggle("w--current", on);
      l.setAttribute("aria-selected", String(on));
      l.setAttribute("tabindex", on ? "0" : "-1");
      if (on) l.dispatchEvent(new CustomEvent("w-tab-active"));
    });
    panes.forEach((p) => {
      const on = p.dataset.wTab === name;
      if (on) {
        p.classList.add("w--tab-active");
        if (!reduceMotion && fadeIn) gsap.fromTo(p, { opacity: 0 }, { opacity: 1, duration: fadeIn / 1000, delay: fadeOut / 1000, ease: "none", clearProps: "opacity" });
      } else p.classList.remove("w--tab-active");
    });
  };
  links.forEach((l) => l.addEventListener("click", (e) => { e.preventDefault(); select(l.dataset.wTab || ""); }));
});

/* ---------- Slider (.w-slider): slide or fade, arrows, dots, autoplay ---------- */
document.querySelectorAll<HTMLElement>(".w-slider").forEach((slider) => {
  const mask = slider.querySelector<HTMLElement>(".w-slider-mask");
  const slides = [...slider.querySelectorAll<HTMLElement>(".w-slide")];
  if (!mask || slides.length < 1) return;
  const nav = slider.querySelector<HTMLElement>(".w-slider-nav");
  const left = slider.querySelector<HTMLElement>(".w-slider-arrow-left");
  const right = slider.querySelector<HTMLElement>(".w-slider-arrow-right");
  const fade = slider.dataset.animation === "fade" || slider.dataset.animation === "cross";
  const dur = Number(slider.dataset.duration ?? 500) / 1000;
  const easing = TRAM_EASE[slider.dataset.easing || "ease"] || "ease";
  const infinite = slider.dataset.infinite === "true";
  const autoplay = slider.dataset.autoplay === "true";
  const delay = Number(slider.dataset.delay ?? 4000);
  const hideArrows = slider.dataset.hideArrows === "true";
  let index = 0;
  let timer = 0;
  const dots: HTMLElement[] = [];
  if (nav) {
    nav.innerHTML = "";
    slides.forEach((_, i) => {
      const d = document.createElement("div");
      d.className = "w-slider-dot";
      d.setAttribute("role", "button");
      d.setAttribute("tabindex", "0");
      d.setAttribute("aria-label", `Show slide ${i + 1} of ${slides.length}`);
      d.addEventListener("click", () => go(i));
      nav.appendChild(d);
      dots.push(d);
    });
  }
  slides.forEach((s) => { s.style.transition = `transform ${dur}s ${easing}, opacity ${dur}s ${easing}`; });
  const paint = () => {
    slides.forEach((s, i) => {
      if (fade) { s.style.opacity = i === index ? "1" : "0"; s.style.transform = `translateX(${-i * 100}%)`; s.style.zIndex = i === index ? "1" : "0"; }
      else s.style.transform = `translateX(${-index * 100}%)`;
      s.setAttribute("aria-hidden", String(i !== index));
      if (i === index) s.dispatchEvent(new CustomEvent("w-slide-active"));
      else s.dispatchEvent(new CustomEvent("w-slide-inactive"));
    });
    dots.forEach((d, i) => d.classList.toggle("w-active", i === index));
    if (hideArrows && !infinite) {
      if (left) left.style.display = index === 0 ? "none" : "";
      if (right) right.style.display = index === slides.length - 1 ? "none" : "";
    }
  };
  const go = (i: number) => {
    index = infinite ? (i + slides.length) % slides.length : Math.max(0, Math.min(slides.length - 1, i));
    paint();
    restart();
  };
  const restart = () => {
    clearTimeout(timer);
    if (autoplay && !reduceMotion) timer = window.setTimeout(() => go(index + 1), delay);
  };
  left?.addEventListener("click", () => go(index - 1));
  right?.addEventListener("click", () => go(index + 1));
  paint();
  restart();
});

/* ---------- Forms (.w-form): show the original success message (connect your form service in README) ---------- */
document.querySelectorAll<HTMLFormElement>(".w-form form").forEach((form) => {
  form.addEventListener("submit", async (e) => {
    const action = form.getAttribute("action");
    const wrap = form.closest(".w-form");
    const done = wrap?.querySelector<HTMLElement>(".w-form-done");
    const fail = wrap?.querySelector<HTMLElement>(".w-form-fail");
    e.preventDefault();
    let ok = true;
    if (action && /^https?:/.test(action)) {
      try {
        const res = await fetch(action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        ok = res.ok;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      form.style.display = "none";
      if (done) done.style.display = "block";
      if (fail) fail.style.display = "none";
    } else if (fail) fail.style.display = "block";
  });
});

/* ---------- Video lightbox (.w-lightbox) ---------- */
document.querySelectorAll<HTMLElement>(".w-lightbox").forEach((a) => {
  const json = a.querySelector<HTMLScriptElement>("script.w-json")?.textContent || a.dataset.lightbox;
  a.addEventListener("click", (e) => {
    e.preventDefault();
    let url = "";
    let img = "";
    try {
      const item = JSON.parse(json || "{}").items?.[0];
      const id = String(item?.url || "").match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/)?.[1];
      url = id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : item?.type === "video" ? item?.url || "" : "";
      if (!url && item?.url) img = item.url;
    } catch {}
    if (!url && !img) return;
    const box = document.createElement("div");
    box.className = "mono-lightbox";
    box.innerHTML = url
      ? `<button type="button" aria-label="Close">×</button><iframe src="${url}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>`
      : `<button type="button" aria-label="Close">×</button><img src="${img}" alt="" style="max-width:90vw;max-height:90vh">`;
    const close = () => box.remove();
    box.addEventListener("click", close);
    document.addEventListener("keydown", function esc(k) { if (k.key === "Escape") { close(); document.removeEventListener("keydown", esc); } });
    document.body.appendChild(box);
  });
});

/* ---------- Webflow Ecommerce leftovers (no shop backend in a static theme): the cart opens as an empty cart, and
   "Add to Cart" leads to the contact page (connect your own checkout, see README) ---------- */
document.querySelectorAll<HTMLElement>(".w-commerce-commercecartwrapper").forEach((cart) => {
  const panel = cart.querySelector<HTMLElement>(".w-commerce-commercecartcontainerwrapper");
  if (!panel) return;
  const show = (on: boolean) => {
    panel.style.display = on ? "flex" : "none";
    cart.querySelector(".w-commerce-commercecartopenlink")?.setAttribute("aria-expanded", String(on));
  };
  cart.querySelector(".w-commerce-commercecartopenlink")?.addEventListener("click", (e) => { e.preventDefault(); show(true); });
  cart.querySelectorAll(".w-commerce-commercecartcloselink").forEach((c) => c.addEventListener("click", (e) => { e.preventDefault(); show(false); }));
  panel.addEventListener("click", (e) => { if (e.target === panel) show(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
});
document.querySelectorAll<HTMLFormElement>("form.w-commerce-commerceaddtocartform").forEach((f) => {
  f.querySelectorAll<HTMLElement>(".w-commerce-commerceaddtocartoptionpill").forEach((pill, _i, all) =>
    pill.addEventListener("click", () => all.forEach((p) => { const on = p === pill; p.classList.toggle("w--ecommerce-pill-selected", on); p.setAttribute("aria-checked", String(on)); })),
  );
  f.addEventListener("submit", (e) => { e.preventDefault(); location.href = "/contact"; });
});

/* ---------- Unicorn Studio WebGL scenes ([data-us-project]): official runtime from its CDN, after the first paint ---------- */
// Only where a scene is actually shown (the template hides it on some screen sizes): nothing loads for hidden ones.
const usScenes = [...document.querySelectorAll<HTMLElement>("[data-us-project]")];
const usShown = () => usScenes.some((el) => getComputedStyle(el).display !== "none" && (!el.checkVisibility || el.checkVisibility()));
let usStarted = false;
const startUs = () => {
  if (usStarted || !usShown()) return;
  usStarted = true;
  afterFirstPaint(() => {
    const s = document.createElement("script");
    // Pinned official runtime from its CDN (Unicorn Studio's terms don't allow bundling the code in a resold theme).
    s.src = root.dataset.usSrc || "https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.2.6/dist/unicornStudio.umd.js";
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => (window as unknown as { UnicornStudio?: { init: () => Promise<unknown> } }).UnicornStudio?.init().catch(() => {});
    document.head.appendChild(s);
  });
};
if (usScenes.length) {
  startUs();
  if (!usStarted) addEventListener("resize", startUs, { passive: true });
}

/* ---------- Smooth scroll: Lenis with the original's settings ---------- */
if (root.dataset.smoothScroll === "on" && !reduceMotion) {
  import("lenis").then(({ default: Lenis }) => {
    const lenis = new Lenis({ lerp: Number(root.dataset.lenisLerp || 0.1), wheelMultiplier: Number(root.dataset.lenisWheel || 1), smoothWheel: true, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href")!;
        if (id.length > 1 && document.querySelector(id)) {
          e.preventDefault();
          lenis.scrollTo(id);
        }
      }),
    );
  });
}

/* ---------- Interactions ---------- */
// Keep scroll-trigger positions in step with the layout, as Webflow's runtime does.
let refreshTimer = 0;
const refresh = () => {
  clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
};
document.fonts?.ready.then(refresh);
if (document.readyState === "complete") refresh();
else addEventListener("load", refresh, { once: true });
const ro = new ResizeObserver(refresh);
document.querySelectorAll("body > *, .main-content > *, .page-content > *, section").forEach((el) => ro.observe(el));

gsap.config({ nullTargetWarn: false });
const tick = () => new Promise<void>((r) => setTimeout(r, 0));
function ix2Groups(phase: "early" | "late") {
  const groups = new Map<string, Record<string, unknown>>();
  for (const [k, e] of Object.entries(data.ix2.events as Record<string, { target: { id?: string; selector?: string } }>)) {
    const key = e.target.selector || e.target.id || k;
    (groups.get(key) || groups.set(key, {}).get(key)!)[k] = e;
  }
  return [...groups.values()].map((events) => () => initIx2({ events: events as never, actionLists: data.ix2.actionLists }, pageId, phase));
}
function ix3Jobs(phase: "early" | "late") {
  return (data.ix3.interactions as unknown[]).map((ix) => () => initIx3({ interactions: [ix] as never, timelines: data.ix3.timelines }, pageId, phase));
}
(async () => {
  const loads: (() => void)[] = [];
  const early2 = ix2Groups("early");
  for (let i = 0; i < early2.length; i += 6) {
    early2.slice(i, i + 6).forEach((job) => job());
    await tick();
  }
  for (const job of ix3Jobs("early")) {
    loads.push(job());
    await tick();
  }
  root.classList.add("w-mod-ix", "w-mod-ix3");
  loads.forEach((play) => play());
  await new Promise((r) => requestAnimationFrame(r));
  for (const job of [...ix2Groups("late"), ...ix3Jobs("late")]) { job(); await tick(); }
  refresh();
})();

(window as unknown as { ScrollTrigger: typeof ScrollTrigger }).ScrollTrigger = ScrollTrigger;
