// v3 interactivity, ported from the design boards' state logic (renderVals in design/v3/*.dc.html).
// Handles: tutor filter, open/close profile (panel on desktop, inline bio on mobile),
// tutor carousel prev/next, philosophy Maths/English toggle, reviews prev/next,
// closing the mobile menu on link tap, and landing on /#section links reliably.

const ON = "background:rgba(255,255,255,0.72);color:#111111";
const OFF = "background:transparent;color:#111111";
const PHIL_ON = "background:#FFFFFF;color:#111111";
const PHIL_OFF = "background:transparent;color:#3B4660";
const MOBILE_MAX = 820;

function isMobile() {
  return window.innerWidth <= MOBILE_MAX;
}

function setStyleTail(btn, tail) {
  // The design keeps the active/inactive look in the inline style string; swap only that tail.
  const base = btn.getAttribute("style").replace(/background:[^;]*;?color:#[0-9A-Fa-f]{6};?\s*$/, "");
  btn.setAttribute("style", base.replace(/;?\s*$/, ";") + tail);
}

function closeAll(section) {
  section.querySelectorAll(".tprofile").forEach((p) => { p.style.display = "none"; });
  section.querySelectorAll(".tutor-card.open").forEach((c) => {
    c.classList.remove("open");
    const label = c.querySelector(".tview span");
    if (label) label.textContent = "View profile";
  });
}

function openTutor(section, card) {
  const name = card.getAttribute("data-tutor");
  if (isMobile()) {
    const wasOpen = card.classList.contains("open");
    closeAll(section);
    if (!wasOpen) {
      card.classList.add("open");
      const label = card.querySelector(".tview span");
      if (label) label.textContent = "Hide profile";
    }
    return;
  }
  closeAll(section);
  const panel = section.querySelector('.tprofile[data-tutor="' + name + '"]');
  if (!panel) return;
  panel.style.display = "flex";
  setTimeout(() => { panel.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 80);
}

function applyFilter(section, filter) {
  closeAll(section);
  section.querySelectorAll(".tutor-card").forEach((c) => {
    const show = filter === "all" || c.getAttribute("data-cat") === filter;
    // Cards are flex via their inline style, so "" would wipe that and misalign the text.
    c.style.display = show ? "flex" : "none";
  });
  section.querySelectorAll('[data-act="filter"]').forEach((b) => {
    setStyleTail(b, b.getAttribute("data-filter") === filter ? ON : OFF);
  });
  // A new filter starts from the first tutor, not wherever the old list was scrolled to.
  const tr = section.querySelector(".tutor-track");
  if (!tr) return;
  padTrackEnd(tr);
  tr.scrollTo({ left: 0, behavior: "instant" });
}

// Tutor carousel paging. Each arrow press moves one full page of tutors the visitor hasn't seen:
// with 6 tutors and 4 per view, "next" shows tutors 5 and 6 only, never 3 to 6 again.
const PER_PAGE_EPSILON = 0.01;

function trackMetrics(tr) {
  if (getComputedStyle(tr).display !== "flex") return null; // the /tutors desktop grid doesn't scroll
  const cards = [...tr.querySelectorAll(".tutor-card")].filter((c) => c.style.display !== "none");
  if (cards.length < 2) return null;
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  if (step <= 0) return null;
  const gap = step - cards[0].offsetWidth;
  const perPage = Math.max(1, Math.floor((tr.clientWidth + gap) / step + PER_PAGE_EPSILON));
  return { count: cards.length, step, perPage };
}

// The last page has fewer cards than a full view, so pad the track's end until that page can
// start on its first unseen card. !important because the phone CSS forces the padding to 0.
function padTrackEnd(tr) {
  const m = trackMetrics(tr);
  const rest = m && m.perPage > 1 ? m.count % m.perPage : 0;
  if (!rest) { tr.style.removeProperty("padding-right"); return; }
  tr.style.setProperty("padding-right", `${(m.perPage - rest) * m.step}px`, "important");
}

function scrollTrack(section, dir) {
  const tr = section.querySelector(".tutor-track");
  if (!tr) return;
  const m = trackMetrics(tr);
  if (!m) { tr.scrollBy({ left: dir * tr.clientWidth, behavior: "smooth" }); return; }
  padTrackEnd(tr);
  const pageWidth = m.perPage * m.step;
  const lastPage = Math.ceil(m.count / m.perPage) - 1;
  const page = Math.min(lastPage, Math.max(0, Math.round(tr.scrollLeft / pageWidth) + dir));
  tr.scrollTo({ left: page * pageWidth, behavior: "smooth" });
}

function scrollReviews(section, dir) {
  const tr = section.querySelector(".fade");
  if (!tr) return;
  tr.scrollBy({ left: dir * Math.max(240, tr.clientWidth - 64), behavior: "smooth" });
}

function setPhil(root, which) {
  root.querySelectorAll("[data-phil-panel]").forEach((p) => {
    p.style.display = p.getAttribute("data-phil-panel") === which ? "" : "none";
  });
  root.querySelectorAll('[data-act="phil"]').forEach((b) => {
    setStyleTail(b, b.getAttribute("data-phil") === which ? PHIL_ON : PHIL_OFF);
  });
}

// The mobile menu is a CSS-only checkbox (#mnav). Untick it when a menu link is tapped, so a
// jump within the same page (e.g. /#problem while on home) doesn't leave the menu open over it.
function closeMobileMenu() {
  const toggle = document.getElementById("mnav");
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

// Arriving at /#section from another page can land at the top on mobile: the page is still
// settling (fonts, images, the booking form island) when the browser does its jump. Jump again
// once everything has loaded, unless the visitor has already started scrolling themselves.
const HASH_SETTLE_MS = 300;
const USER_SCROLL_EVENTS = ["wheel", "touchstart", "keydown"];

function settleHashScroll() {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id) return;
  let userMoved = false;
  const markMoved = () => { userMoved = true; };
  USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, markMoved, { once: true, passive: true }));
  const jump = () => {
    const target = document.getElementById(id);
    if (!userMoved && target) target.scrollIntoView({ block: "start" });
  };
  const afterLoad = () => setTimeout(jump, HASH_SETTLE_MS);
  if (document.readyState === "complete") { afterLoad(); return; }
  window.addEventListener("load", afterLoad, { once: true });
}

export function initV3Ui() {
  settleHashScroll();
  const padAllTracks = () => document.querySelectorAll(".tutor-track").forEach(padTrackEnd);
  padAllTracks();
  window.addEventListener("resize", padAllTracks, { passive: true });
  document.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest(".mmenu a")) closeMobileMenu();
    const el = e.target instanceof Element ? e.target.closest("[data-act]") : null;
    if (!el) return;
    const act = el.getAttribute("data-act");
    const tutors = el.closest("#tutors");
    switch (act) {
      case "filter":
        if (tutors) applyFilter(tutors, el.getAttribute("data-filter") || "all");
        break;
      case "open":
        if (tutors) openTutor(tutors, el);
        break;
      case "close":
        if (tutors) closeAll(tutors);
        break;
      case "prev":
        if (tutors) scrollTrack(tutors, -1);
        break;
      case "next":
        if (tutors) scrollTrack(tutors, 1);
        break;
      case "rev-prev": {
        const s = el.closest("#reviews");
        if (s) scrollReviews(s, -1);
        break;
      }
      case "rev-next": {
        const s = el.closest("#reviews");
        if (s) scrollReviews(s, 1);
        break;
      }
      case "phil":
        setPhil(document, el.getAttribute("data-phil") || "math");
        break;
      default:
        break;
    }
  });
}
