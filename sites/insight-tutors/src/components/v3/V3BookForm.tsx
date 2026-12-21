import { useState } from "react";

/**
 * v3 "Book a free lesson" form. Step 1 matches the design board exactly
 * (name, student name, mobile, email). Step 2 keeps the questions the live
 * site already collects (year level, subjects, tutor preference, availability,
 * referral) so /api/enquiry keeps receiving the same payloads.
 */

type TutorPreference = "male" | "female" | "both";
type FormStep = "contact" | "q2" | "done";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const WEEKEND_DAYS = ["Sat", "Sun"] as const;
const WEEKDAY_TIMES = ["4:00-5:00", "5:00-6:00", "6:00-7:00", "7:00-8:00"] as const;
const WEEKEND_TIMES = ["9:00-10:00", "10:00-11:00", "11:00-12:00"] as const;

const GRADES = [
  "Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6",
  "Year 7", "Year 8", "Year 9", "Year 10", "Year 11", "Year 12",
] as const;

const REFERRAL_SOURCES = ["Google search", "Google Maps", "Word of mouth", "Other"] as const;
const SUBJECTS_YEARS_1_10 = ["Mathematics", "English"] as const;
const SUBJECTS_YEARS_11_12 = [
  "English", "English Literature", "English Language",
  "General Mathematics", "Mathematical Methods", "Specialist Mathematics",
] as const;

const TUTOR_PREFERENCE_OPTIONS: { value: TutorPreference; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "both", label: "No preference" },
];

const ENQUIRY_ENDPOINT = "/api/enquiry";
const CONTACT_PHONE = "0426 719 991";
const SERVER_ERROR_MESSAGE = `Something went wrong on our end and your enquiry didn't go through. Please call or text ${CONTACT_PHONE} and we'll sort it out.`;
const NETWORK_ERROR_MESSAGE = `We couldn't reach the server. Check your connection and try again, or call or text ${CONTACT_PHONE}.`;
const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
const SERVER_ERROR_STATUS = 500;

type EnquiryResult = { ok: true } | { ok: false; message: string };

function reportFormError(error: unknown, context: Record<string, unknown>): void {
  console.error("[V3BookForm] submission failed", { error, ...context });
}

async function postEnquiry(payload: Record<string, unknown>): Promise<EnquiryResult> {
  let res: Response;
  try {
    res = await fetch(ENQUIRY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    reportFormError(error, { stage: "network", type: payload.type });
    return { ok: false, message: NETWORK_ERROR_MESSAGE };
  }
  const raw = await res.text();
  let data: { success?: boolean; message?: string } | null = null;
  try {
    data = JSON.parse(raw) as { success?: boolean; message?: string };
  } catch {
    data = null;
  }
  if (data === null) {
    reportFormError(new Error(`Non-JSON response (HTTP ${res.status})`), {
      stage: "parse", status: res.status, bodyPreview: raw.slice(0, 500), type: payload.type,
    });
    return { ok: false, message: SERVER_ERROR_MESSAGE };
  }
  if (!res.ok || !data.success) {
    if (res.status >= SERVER_ERROR_STATUS) {
      reportFormError(new Error(data.message ?? `HTTP ${res.status}`), {
        stage: "server", status: res.status, type: payload.type,
      });
      return { ok: false, message: data.message ?? SERVER_ERROR_MESSAGE };
    }
    return { ok: false, message: data.message ?? GENERIC_ERROR_MESSAGE };
  }
  return { ok: true };
}

// Styles copied from the design board so the island renders identically to the static mock.
const S = {
  form: { marginTop: 26, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 } as const,
  label: { display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 500 } as const,
  input: { padding: "13px 14px", border: "1px solid #DCDCE0", borderRadius: 14, background: "#FFFFFF", font: "inherit", fontSize: 15 } as const,
  button: { gridColumn: "1/-1", font: "inherit", fontWeight: 500, border: "none", background: "#111111", color: "#FFFFFF", borderRadius: 999, padding: 15, minHeight: 50, cursor: "pointer" } as const,
  error: { gridColumn: "1/-1", margin: 0, fontSize: 14, color: "#B3261E" } as const,
  full: { gridColumn: "1/-1" } as const,
  chip: (on: boolean) => ({
    font: "inherit", fontSize: 14, fontWeight: 500, cursor: "pointer", borderRadius: 999, padding: "8px 14px",
    border: on ? "1px solid #2F6FBF" : "1px solid #DCDCE0", background: on ? "#2F6FBF" : "#FFFFFF", color: on ? "#FFFFFF" : "#111111",
  }) as const,
  slot: (on: boolean) => ({
    width: 28, height: 28, borderRadius: 8, border: on ? "1px solid #2F6FBF" : "1px solid #DCDCE0",
    background: on ? "#2F6FBF" : "#FFFFFF", color: on ? "#FFFFFF" : "transparent", cursor: "pointer", fontSize: 12,
  }) as const,
  small: { fontSize: 13, color: "#6B6B70", margin: 0 } as const,
};

function getSubjectsForGrade(grade: string): readonly string[] {
  const yearNum = parseInt(grade.replace("Year ", ""), 10);
  return yearNum >= 11 ? SUBJECTS_YEARS_11_12 : SUBJECTS_YEARS_1_10;
}

function slotKey(day: string, time: string) {
  return `${day}-${time}`;
}

function SlotGrid({
  days, times, selectedSlots, onToggle,
}: {
  days: readonly string[];
  times: readonly string[];
  selectedSlots: Set<string>;
  onToggle: (day: string, time: string) => void;
}) {
  return (
    <table style={{ borderCollapse: "collapse", fontSize: 12 }}>
      <thead>
        <tr>
          <th style={{ width: 88 }} />
          {days.map((day) => (
            <th key={day} style={{ padding: "0 4px 6px", fontWeight: 500, color: "#6B6B70" }}>{day}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {times.map((time) => (
          <tr key={time}>
            <td style={{ padding: "4px 10px 4px 0", whiteSpace: "nowrap", color: "#3A3A40" }}>{time}</td>
            {days.map((day) => {
              const key = slotKey(day, time);
              const active = selectedSlots.has(key);
              return (
                <td key={day} style={{ padding: 4, textAlign: "center" }}>
                  <button type="button" onClick={() => onToggle(day, time)} aria-label={`${day} ${time}`} aria-pressed={active} style={S.slot(active)}>✓</button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function V3BookForm() {
  const [formStep, setFormStep] = useState<FormStep>("contact");
  const [name, setName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [grade, setGrade] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [referralOther, setReferralOther] = useState("");
  const [tutorPreference, setTutorPreference] = useState<TutorPreference | null>(null);
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());
  const [selectedSubjects, setSelectedSubjects] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step1Error, setStep1Error] = useState("");
  const [submitError, setSubmitError] = useState("");

  const toggleSlot = (day: string, time: string) => {
    const key = slotKey(day, time);
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(key)) { next.delete(key); } else { next.add(key); }
      return next;
    });
  };

  const toggleSubject = (subject: string) => {
    setSelectedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subject)) { next.delete(subject); } else { next.add(subject); }
      return next;
    });
  };

  const handleContinue = async () => {
    if (!name.trim() || !studentName.trim() || !mobile.trim()) {
      setStep1Error("Please fill in your name, the student's name, and a mobile number.");
      return;
    }
    setStep1Error("");
    setIsSubmitting(true);
    setSubmitError("");
    const result = await postEnquiry({ type: "partial", name, student_name: studentName, mobile, email });
    if (result.ok) { setFormStep("q2"); } else { setSubmitError(result.message); }
    setIsSubmitting(false);
  };

  const handleSubmit = async () => {
    if (!grade) {
      setSubmitError("Please select a year level.");
      return;
    }
    setIsSubmitting(true);
    setSubmitError("");
    const result = await postEnquiry({
      type: "complete",
      name, student_name: studentName, mobile, email,
      grade,
      subjects: selectedSubjects.size > 0 ? Array.from(selectedSubjects).join(", ") : "Not provided",
      tutor_preference: tutorPreference ?? "No preference",
      availability: selectedSlots.size > 0 ? Array.from(selectedSlots).join(", ") : "Not provided",
      referral_source: referralSource === "Other" ? `Other: ${referralOther}` : referralSource || "Not provided",
    });
    if (result.ok) { setFormStep("done"); } else { setSubmitError(result.message); }
    setIsSubmitting(false);
  };

  if (formStep === "done") {
    return (
      <div style={{ marginTop: 26, textAlign: "center", padding: "24px 0 8px" }}>
        <div style={{ fontSize: 22, fontWeight: 600 }}>We'll be in touch soon</div>
        <p style={{ ...S.small, marginTop: 8 }}>Thanks for reaching out. Expect a reply within 24 hours.</p>
      </div>
    );
  }

  if (formStep === "q2") {
    return (
      <form style={S.form} onSubmit={(e) => { e.preventDefault(); void handleSubmit(); }}>
        <p style={{ ...S.small, ...S.full, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>Step 2 of 2</p>
        <label style={{ ...S.label, ...S.full }}>
          Year level
          <select value={grade} onChange={(e) => { setGrade(e.target.value); setSelectedSubjects(new Set()); }} style={S.input}>
            <option value="">Select year level…</option>
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        {grade && (
          <div style={S.full}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Subject</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {getSubjectsForGrade(grade).map((subject) => (
                <button key={subject} type="button" onClick={() => toggleSubject(subject)} style={S.chip(selectedSubjects.has(subject))}>{subject}</button>
              ))}
            </div>
          </div>
        )}
        <div style={S.full}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>Tutor preference</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {TUTOR_PREFERENCE_OPTIONS.map(({ value, label }) => (
              <button key={value} type="button" onClick={() => setTutorPreference(tutorPreference === value ? null : value)} style={S.chip(tutorPreference === value)}>{label}</button>
            ))}
          </div>
        </div>
        <div style={S.full}>
          <div style={{ fontSize: 14, fontWeight: 500 }}>When suits you? <span style={{ fontWeight: 400, color: "#6B6B70" }}>(optional)</span></div>
          <p style={{ ...S.small, marginTop: 4 }}>Try to pick at least 3. We can figure it out together.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24, marginTop: 12 }}>
            <div>
              <p style={{ ...S.small, fontWeight: 600, marginBottom: 6 }}>Weekdays</p>
              <div style={{ overflowX: "auto" }}>
                <SlotGrid days={WEEKDAYS} times={WEEKDAY_TIMES} selectedSlots={selectedSlots} onToggle={toggleSlot} />
              </div>
            </div>
            <div>
              <p style={{ ...S.small, fontWeight: 600, marginBottom: 6 }}>Weekends</p>
              <div style={{ overflowX: "auto" }}>
                <SlotGrid days={WEEKEND_DAYS} times={WEEKEND_TIMES} selectedSlots={selectedSlots} onToggle={toggleSlot} />
              </div>
            </div>
          </div>
        </div>
        <label style={{ ...S.label, ...S.full }}>
          Where did you find us?
          <select value={referralSource} onChange={(e) => { setReferralSource(e.target.value); setReferralOther(""); }} style={S.input}>
            <option value="">Select…</option>
            {REFERRAL_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {referralSource === "Other" && (
            <input type="text" value={referralOther} onChange={(e) => setReferralOther(e.target.value)} placeholder="Please tell us where you found us" style={S.input} />
          )}
        </label>
        {submitError && <p style={S.error}>{submitError}</p>}
        <button type="submit" disabled={isSubmitting || (referralSource === "Other" && referralOther.trim() === "")} style={{ ...S.button, opacity: isSubmitting ? 0.6 : 1 }}>
          {isSubmitting ? "Sending…" : "Request my free lesson"}
        </button>
      </form>
    );
  }

  return (
    <form style={S.form} onSubmit={(e) => { e.preventDefault(); void handleContinue(); }}>
      <label style={S.label}>Your name<input type="text" value={name} onChange={(e) => setName(e.target.value)} style={S.input} /></label>
      <label style={S.label}>Student's name<input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} style={S.input} /></label>
      <label style={S.label}>Mobile<input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} style={S.input} /></label>
      <label style={S.label}>Email (optional)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={S.input} /></label>
      {step1Error && <p style={S.error}>{step1Error}</p>}
      {submitError && <p style={S.error}>{submitError}</p>}
      <button type="submit" disabled={isSubmitting} style={{ ...S.button, opacity: isSubmitting ? 0.6 : 1 }}>
        {isSubmitting ? "Sending…" : "Request my free lesson"}
      </button>
    </form>
  );
}
