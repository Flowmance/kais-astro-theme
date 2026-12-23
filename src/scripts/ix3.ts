/**
 * Replays the template's Webflow Interactions 3 data (src/data/ix3.json) with GSAP, ScrollTrigger and SplitText,
 * following the same rules as Webflow's runtime: eases by index, tween types (to / from / fromTo / set), staggers,
 * split text with masks, scroll triggers (start/end/scrub/clamp/toggle actions), hover (play / reverse) and load.
 * Written for this theme (Morph, 2026-11-13); no Webflow code is shipped.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";

type TargetSpec = [string, unknown, { relationship?: string; filterBy?: [string, unknown]; firstMatchOnly?: boolean }?];
type Trigger = [string, Record<string, any>, TargetSpec?];
interface Interaction { id: string; scope: { type: string; value?: string[] }; triggers: Trigger[]; timelineIds: string[]; deleted?: boolean; conditionalPlayback?: { type: string; behavior: string; breakpoints?: string[] }[] }
const BP: Record<string, string> = { main: "(min-width: 992px)", medium: "(min-width: 768px) and (max-width: 991px)", small: "(min-width: 480px) and (max-width: 767px)", tiny: "(max-width: 479px)" };
/** Webflow's "don't animate on these breakpoints" setting. */
const skippedHere = (ix: Interaction) =>
  (ix.conditionalPlayback ?? []).some((c) => c.type === "breakpoint" && c.behavior === "dont-animate" && (c.breakpoints ?? []).some((b) => BP[b] && matchMedia(BP[b]).matches));
interface Action {
  id: string;
  targets: TargetSpec[];
  timing?: { duration?: number; position?: number | string; stagger?: Record<string, any>; ease?: number | Record<string, any>; repeat?: number; repeatDelay?: number; yoyo?: boolean };
  tt?: number;
  properties?: Record<string, Record<string, [unknown, unknown] | unknown>>;
  splitText?: { type: string; mask?: string } | string;
}
interface Timeline { id: string; actions: Action[]; settings?: Record<string, any>; deleted?: boolean }

const EASES = ["none", "power1.in", "power1.out", "power1.inOut", "power2.in", "power2.out", "power2.inOut", "power3.in", "power3.out", "power3.inOut", "power4.in", "power4.out", "power4.inOut", "back.in", "back.out", "back.inOut", "bounce.in", "bounce.out", "bounce.inOut", "circ.in", "circ.out", "circ.inOut", "elastic.in", "elastic.out", "elastic.inOut", "expo.in", "expo.out", "expo.inOut", "sine.in", "sine.out", "sine.inOut"];

const customEases = new Map<string, gsap.EaseFunction>();
/** Webflow eases: an index into EASES, or a custom bezier drawn on a 160 x 160 grid (y down), e.g. "M0,160 C112,160 32,0 160,0". */
const ease = (e: unknown): string | gsap.EaseFunction => {
  if (e == null) return "none";
  if (typeof e === "number") return EASES[e] || "none";
  const c = e as { type?: string; bezierCurve?: string };
  if (c.type === "customEase" && c.bezierCurve) {
    let f = customEases.get(c.bezierCurve);
    if (!f) {
      const n = c.bezierCurve.match(/-?\d*\.?\d+/g)!.map(Number);
      const pts: string[] = [];
      for (let i = 0; i < n.length; i += 2) pts.push(`${+(n[i] / 160).toFixed(4)},${+(1 - n[i + 1] / 160).toFixed(4)}`);
      f = CustomEase.create("wfc" + customEases.size, `M${pts[0]} C${pts.slice(1).join(" ")}`);
      customEases.set(c.bezierCurve, f);
    }
    return f;
  }
  return "none";
};
const toSec = (v: unknown) => (typeof v === "string" && v.endsWith("ms") ? parseFloat(v) / 1000 : (v as number));

function resolve(spec: TargetSpec | undefined, trigger: Element | null): Element[] {
  if (!spec) return trigger ? [trigger] : [];
  const [type, value, opts = {}] = spec;
  let found: Element[] = [];
  if (type === "wf:trigger-only") {
    // newer data: ["wf:trigger-only", ["", ["descendants", ".selector"]]] = matching elements inside the trigger
    const rel = Array.isArray(value) ? (value[1] as [string, string] | undefined) : undefined;
    if (trigger && rel && rel[0] === "descendants" && rel[1]) return Array.from(trigger.querySelectorAll(rel[1]));
    return trigger ? [trigger] : [];
  }
  if (type === "wf:body") return [document.body];
  if (type === "wf:class") {
    const sel = (value as string[]).map((c) => c.split(".").filter(Boolean).join(".")).filter(Boolean).map((c) => "." + c).join(",");
    if (!sel) return [];
    const within = opts.relationship === "within" && trigger;
    found = Array.from((within ? trigger : document).querySelectorAll(sel));
  } else if (type === "wf:selector") {
    found = Array.from(document.querySelectorAll(Array.isArray(value) ? value.join(",") : String(value)));
  } else if (type === "wf:inst") {
    const [page, id] = value as [string, string];
    found = Array.from(document.querySelectorAll(`[data-wf-target*=${JSON.stringify(JSON.stringify([page, id]))}]`));
  } else if (type === "wf:id") {
    const el = document.getElementById(String(value));
    found = el ? [el] : [];
  }
  return opts.firstMatchOnly ? found.slice(0, 1) : found;
}

const splits = new Map<Element, SplitText>();
function splitParts(targets: Element[], cfg: Action["splitText"]): Element[] {
  if (!cfg) return targets;
  const c = typeof cfg === "string" ? { type: cfg } : cfg;
  const type = c.type as "chars" | "words" | "lines";
  const out: Element[] = [];
  for (const t of targets) {
    let s = splits.get(t);
    if (!s) {
      const types = type === "chars" ? "words, chars" : type;
      s = SplitText.create(t, { type: types, mask: (c.mask as "chars" | "words" | "lines") || undefined, charsClass: "gsap_split_letter++", wordsClass: "gsap_split_word++", linesClass: "gsap_split_line++" });
      splits.set(t, s);
      // links inside split text keep their name (SplitText hides the letters from screen readers)
      t.querySelectorAll("a").forEach((a) => { if (!a.getAttribute("aria-label")) a.setAttribute("aria-label", a.textContent?.trim() || ""); });
      // SplitText puts aria-label on the element; on <p>/<div> that is not allowed, so give screen readers a hidden copy.
      const label = t.getAttribute("aria-label");
      if (label && !t.getAttribute("role") && /^(P|DIV|SPAN)$/.test(t.tagName)) {
        t.removeAttribute("aria-label");
        const sr = document.createElement("span");
        sr.className = "mono-sr-only";
        sr.textContent = label;
        t.appendChild(sr);
      }
    }
    out.push(...((s as any)[type] as Element[]));
  }
  return out.length ? out : targets;
}

/** The theme's colour variables in the animation data: "var(--name)", or a see-through step of one: "color-mix(in srgb, var(--name) 20%, transparent)". */
const VAR_COLOR = /^(?:color-mix\(in srgb, )?var\((--[\w-]+)\)(?: ([\d.]+)%, transparent\))?$/;
const rgbaOf = new Map<string, number[]>();
/** GSAP can't start a tween from a CSS variable (it would start from black), so read the colour the variable has on the element. */
function varColor(value: string, el: Element): string {
  const [, name, percent] = VAR_COLOR.exec(value)!;
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw) return value;
  let c = rgbaOf.get(raw);
  if (!c) {
    // let the browser translate any CSS colour notation (hex, name, hsl, oklch...) to red, green, blue, alpha
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = raw;
    probe.style.color = `color-mix(in srgb, ${raw} 100%, transparent)`;
    const out = getComputedStyle(probe).color;
    probe.remove();
    const n = (out.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    c = [...n.slice(0, 3).map((v) => Math.round(out.startsWith("color(") ? v * 255 : v)), n[3] ?? 1];
    rgbaOf.set(raw, c);
  }
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${+(c[3] * (percent ? +percent / 100 : 1)).toFixed(4)})`;
}

function tweenConfig(prop: string, values: Record<string, any>) {
  const to: Record<string, any> = {};
  const from: Record<string, any> = {};
  for (const k of Object.keys(values || {})) {
    const v = values[k];
    let a = Array.isArray(v) ? v[1] : v;
    let b = Array.isArray(v) ? v[0] : undefined;
    if (prop === "wf:transform" && (k === "opacity" || k === "autoAlpha")) {
      if (typeof a === "string") a = parseFloat(a) / 100;
      if (typeof b === "string") b = parseFloat(b) / 100;
    } else if (prop === "wf:transform" && (k === "xPercent" || k === "yPercent")) {
      if (typeof a === "string") a = parseFloat(a);
      if (typeof b === "string") b = parseFloat(b);
    }
    const live = (x: unknown) => (typeof x === "string" && VAR_COLOR.test(x) ? (_i: number, el: Element) => varColor(x, el) : x);
    if (a != null) to[k] = live(a);
    if (b != null) from[k] = live(b);
  }
  return { to, from };
}

function build(tl: gsap.core.Timeline, def: Timeline, trigger: Element | null) {
  const seen = new Map<string, Set<string>>();
  for (const a of def.actions ?? []) {
    let targets: Element[] = [];
    for (const spec of a.targets ?? []) targets.push(...resolve(spec, trigger));
    targets = [...new Set(targets)];
    if (!targets.length) continue;
    const splitKey = a.splitText ? (typeof a.splitText === "string" ? a.splitText : a.splitText.type) : "none";
    const els = splitParts(targets, a.splitText);
    const key = JSON.stringify(a.targets) + splitKey;
    let first = true;
    for (const vals of Object.values(a.properties ?? {})) {
      const set = seen.get(key) || new Set();
      seen.set(key, set);
      for (const k of Object.keys((vals as object) || {})) (set.has(k) ? (first = false) : set.add(k));
    }
    const t = a.timing ?? {};
    let dur = t.duration ?? 0.5;
    const stagger = t.stagger
      ? {
          ...(t.stagger.amount != null && { amount: toSec(t.stagger.amount) }),
          ...(t.stagger.each != null && { each: toSec(t.stagger.each) }),
          ...(t.stagger.from != null && { from: t.stagger.from }),
          ...(t.stagger.ease != null && { ease: ease(t.stagger.ease) }),
        }
      : undefined;
    if (stagger && dur === 0) dur = 0.001;
    const pos = typeof t.position === "string" && t.position.endsWith("ms") ? toSec(t.position) : (t.position ?? 0);
    const base: gsap.TweenVars = {
      force3D: true,
      ...(!first && { immediateRender: false }),
      ...(a.tt !== 3 && { duration: toSec(dur) }),
      ...(t.repeat != null && { repeat: t.repeat }),
      ...(t.repeatDelay != null && { repeatDelay: toSec(t.repeatDelay) }),
      ...(t.yoyo != null && { yoyo: t.yoyo }),
      ...(stagger && { stagger }),
      ease: ease(t.ease),
    };
    for (const [prop, vals] of Object.entries(a.properties ?? {})) {
      if (prop !== "wf:transform" && prop !== "wf:style") continue;
      const { to, from } = tweenConfig(prop, vals as Record<string, any>);
      const hasTo = Object.keys(to).length > 0;
      const hasFrom = Object.keys(from).length > 0;
      const tt = a.tt ?? 0;
      if ((tt === 0 || tt === 3) && !hasTo) continue;
      if (tt === 1 && !hasFrom) continue;
      if (tt === 2 && !hasTo && !hasFrom) continue;
      if (tt === 1) tl.from(els, { ...base, ...from }, pos as number);
      else if (tt === 2) tl.fromTo(els, { ...from }, { ...base, ...to }, pos as number);
      else if (tt === 3) tl.set(els, { ...base, ...to }, pos as number);
      else tl.to(els, { ...base, ...to }, pos as number);
    }
  }
}

function newTimeline(def: Timeline) {
  const s = def.settings || {};
  return gsap.timeline({
    paused: true,
    defaults: {
      ...(s.duration != null && { duration: toSec(s.duration) }),
      ...(s.ease != null && { ease: ease(s.ease) }),
    },
    ...(s.delay != null && { delay: toSec(s.delay) }),
    ...(s.repeat != null && { repeat: s.repeat }),
    ...(s.yoyo != null && { yoyo: s.yoyo }),
  });
}

function isDynamic(def: Timeline) {
  return (def.actions ?? []).some((a) => (a.targets ?? []).some((t) => t[0] === "wf:trigger-only" || t[2]?.relationship === "within"));
}

/** Interactions that matter for the first screen: load triggers, or triggers already on screen. */
function isEarly(ix: Interaction) {
  return ix.triggers.some(([type, , spec]) => {
    if (type === "wf:load") return true;
    if (!spec) return false;
    return resolve(spec, null).some((el) => el.getBoundingClientRect().top < innerHeight);
  });
}

/**
 * phase "early": load interactions and those triggered on the first screen (runs before the first paint, then the
 * page is revealed); phase "late": everything else, right after the first paint (below the fold, so nothing shows).
 */
export function initIx3(data: { interactions: Interaction[]; timelines: Timeline[] }, pageId: string, phase: "early" | "late" | "all" = "all") {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  const defs = new Map(data.timelines.filter((t) => !t.deleted).map((t) => [t.id, t]));
  const loads: gsap.core.Timeline[] = [];
  for (const ix of data.interactions) {
    if (ix.deleted || skippedHere(ix)) continue;
    if (ix.scope.type === "pages" && !(ix.scope.value ?? []).includes(pageId)) continue;
    if (phase !== "all" && isEarly(ix) !== (phase === "early")) continue;
    for (const tid of ix.timelineIds) {
      const def = defs.get(tid);
      if (!def) continue;
      const dynamic = isDynamic(def);
      const shared = new Map<Element | null, gsap.core.Timeline>();
      const timelineFor = (trigger: Element | null) => {
        const k = dynamic ? trigger : null;
        let tl = shared.get(k);
        if (!tl) {
          tl = newTimeline(def);
          build(tl, def, k);
          shared.set(k, tl);
        }
        return tl;
      };
      const seenTriggers = new Set<string>();
      for (const [type, cfg, spec] of ix.triggers) {
        const tk = JSON.stringify([type, cfg, spec]);
        if (seenTriggers.has(tk)) continue; // the same trigger twice acts once
        seenTriggers.add(tk);
        const triggers = spec ? resolve(spec, null) : [null];
        for (const trigger of triggers) {
          const tl = timelineFor(trigger);
          if (type === "wf:load") loads.push(tl);
          else if (type === "wf:hover" && trigger) {
            const ev = cfg.pluginConfig?.type === "mouseleave" ? "mouseleave" : "mouseenter";
            // an enter trigger without a leave trigger replays from the start on every hover
            const lone = !ix.triggers.some(([t2, c2]) => t2 === "wf:hover" && (c2 as Record<string, any>).pluginConfig?.type === "mouseleave");
            trigger.addEventListener(ev, () => (cfg.control === "reverse" ? tl.reverse() : lone && tl.progress() === 1 ? tl.restart() : tl.play()));
          } else if (type === "wf:click" && trigger) {
            trigger.addEventListener("click", () => {
              if (cfg.control === "reverse") tl.reverse();
              else if (cfg.control === "togglePlayReverse") (tl.progress() === 0 || tl.reversed() ? tl.play() : tl.reverse());
              else tl.play();
            });
          } else if (type === "wf:scroll" && trigger) {
            const c = cfg.scrollTriggerConfig || {};
            const acts = [c.enter || "none", c.leave || "none", c.enterBack || "none", c.leaveBack || "none"];
            const vars: ScrollTrigger.Vars & { animation?: gsap.core.Animation } = {
              trigger,
              start: c.clamp ? `clamp(${c.start})` : c.start || "top bottom",
              end: c.clamp ? `clamp(${c.end})` : c.end || "bottom top",
              scrub: c.scrub ?? false,
              horizontal: c.horizontal || false,
            };
            if (c.pin === true && trigger.parentElement !== document.body) vars.pin = true;
            if (vars.scrub !== false && vars.scrub != null) vars.animation = tl;
            else {
              const run = (a: string) => () => {
                if (a === "play") tl.play();
                else if (a === "pause") tl.pause();
                else if (a === "resume") tl.resume();
                else if (a === "reverse") tl.reverse();
                else if (a === "restart") tl.restart();
                else if (a === "reset") tl.pause(0);
                else if (a === "complete") tl.progress(1);
              };
              if (acts[0] !== "none") vars.onEnter = run(acts[0]);
              if (acts[1] !== "none") vars.onLeave = run(acts[1]);
              if (acts[2] !== "none") vars.onEnterBack = run(acts[2]);
              if (acts[3] !== "none") vars.onLeaveBack = run(acts[3]);
            }
            ScrollTrigger.create(vars);
          }
        }
      }
    }
  }
  if (phase === "all") document.documentElement.classList.add("w-mod-ix3");
  return () => loads.forEach((tl) => tl.play());
}
