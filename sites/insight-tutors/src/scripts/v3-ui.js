// v3 interactivity, ported from the design boards' state logic (renderVals in design/v3/*.dc.html).
// Handles: tutor filter, open/close profile (panel on desktop, inline bio on mobile),
// tutor carousel prev/next, philosophy Maths/English toggle, reviews prev/next.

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
    c.style.display = show ? "" : "none";
  });
  section.querySelectorAll('[data-act="filter"]').forEach((b) => {
    setStyleTail(b, b.getAttribute("data-filter") === filter ? ON : OFF);
  });
}

function scrollTrack(section, dir) {
  const tr = section.querySelector(".tutor-track");
  if (!tr) return;
  const c0 = tr.querySelector(".tutor-card");
  let step = c0 ? c0.offsetWidth + 12 : tr.clientWidth;
  if (!isMobile()) step = tr.clientWidth;
  tr.scrollBy({ left: dir * step, behavior: "smooth" });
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

export function initV3Ui() {
  document.addEventListener("click", (e) => {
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
