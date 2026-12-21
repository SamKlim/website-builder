import { TUTORS, type Tutor } from "./tutors";

/** Presentation helpers for the v3 tutor cards and profile panels (from design/v3). */

type V3Tutor = Tutor & {
  atarShort: string;
  atarLabel: string;
  showAtar: boolean;
  cardLine: string;
  bookLabel: string;
  expertiseDots: string;
};

const CARD_LINES: Record<string, string> = {
  Samantha: "Tutors VCE Math Methods, VCE General Maths and Year 1-10 Maths",
  Georgia: "Tutors VCE Math Methods and Year 1-10 Maths",
  Sophie: "Tutors VCE Math Methods and Year 1-10 Maths",
  Stephanie: "Tutors VCE English/English Literature, VCE Biology, Year 7-10 English",
};

// The boards hide the ATAR chip for tutors whose score is not confirmed, and for Zara.
const HIDE_ATAR = new Set(["Michaela", "Zara"]);

export function v3Tutors(filter: "all" | "math" | "english" = "all"): V3Tutor[] {
  return TUTORS.filter((t) => filter === "all" || t.category === filter).map((t) => ({
    ...t,
    atarShort: t.atar.split(" · ")[0],
    atarLabel: `ATAR ${t.atar}`,
    showAtar: !HIDE_ATAR.has(t.name) && !/TBC/.test(t.atar),
    cardLine: CARD_LINES[t.name] ?? `Tutors ${t.expertise}`,
    bookLabel: `Book a free lesson with ${t.name}`,
    expertiseDots: t.expertise.split(", ").join(" · "),
  }));
}
