import React, { useEffect, useMemo, useState } from "react";
import { Card } from "./ui.jsx";
import { soundEngine } from "../utils/audio.js";

const FLASHCARD_DECK = [
  {
    id: "fc-phy-1",
    subject: "Physics · Mechanics",
    prompt: "What is the moment of inertia of a solid sphere about any diameter?",
    answer: "I = (2/5) MR²",
    note: "Contrast with hollow sphere (2/3 MR²) and solid cylinder about its axis (1/2 MR²).",
  },
  {
    id: "fc-phy-2",
    subject: "Physics · Electrodynamics",
    prompt: "How does drift velocity (v_d) relate to electric current (I) and free-electron density (n)?",
    answer: "I = n · e · A · v_d",
    note: "Typically ~10⁻⁴ m/s in copper wires, while the electric field signal propagates near c.",
  },
  {
    id: "fc-chem-1",
    subject: "Chemistry · Equilibrium",
    prompt: "Write the relation between Kp and Kc for a gaseous reversible reaction.",
    answer: "Kp = Kc (RT)^Δng",
    note: "Δng = (moles of gaseous products) − (moles of gaseous reactants). Solids and liquids are excluded.",
  },
  {
    id: "fc-chem-2",
    subject: "Chemistry · Organic",
    prompt: "Which reagent selectively reduces aldehydes/ketones without reducing esters or carboxylic acids?",
    answer: "NaBH₄ (Sodium borohydride)",
    note: "LiAlH₄ reduces all four functional groups; NaBH₄ stays selective toward C=O in aldehydes, ketones, and acyl chlorides.",
  },
  {
    id: "fc-math-1",
    subject: "Mathematics · Calculus",
    prompt: "State King's Property for definite integrals on [a, b].",
    answer: "∫[a→b] f(x) dx = ∫[a→b] f(a + b − x) dx",
    note: "Essential for symmetric trigonometric integrals such as ∫[0→π/2] sinⁿx / (sinⁿx + cosⁿx) dx = π/4.",
  },
  {
    id: "fc-trigo-1",
    subject: "Trigonometry · Aarush Samal Note",
    prompt: "State the exact product identity for sin θ · sin(60° − θ) · sin(60° + θ).",
    answer: "(1/4) sin(3θ)",
    note: "Paired cosine form: cos θ · cos(60° − θ) · cos(60° + θ) = (1/4) cos(3θ). Practised inside Trigo Lab.",
  },
  {
    id: "fc-bio-1",
    subject: "Biology · Genetics",
    prompt: "In eukaryotic transcription, which RNA polymerase synthesizes mRNA precursors (hnRNA)?",
    answer: "RNA Polymerase II",
    note: "RNA Pol I transcribes rRNAs (28S, 18S, 5.8S); RNA Pol III transcribes tRNA, 5S rRNA, and snRNAs.",
  },
  {
    id: "fc-com-1",
    subject: "Commerce · Accountancy",
    prompt: "What is the standard quick (acid-test) ratio formula?",
    answer: "Quick Assets / Current Liabilities",
    note: "Quick Assets = Current Assets − Inventory − Prepaid Expenses. Ideal benchmark is 1 : 1.",
  },
  {
    id: "fc-hum-1",
    subject: "Humanities · Polity",
    prompt: "Which constitutional article empowers the Supreme Court to issue writs for Fundamental Rights?",
    answer: "Article 32 (Right to Constitutional Remedies)",
    note: "Dr. B.R. Ambedkar described Article 32 as the heart and soul of the Indian Constitution.",
  },
];

export function FlashcardDeck3D({ userId }) {
  const storageKey = `study-shelf-flashcards:${userId || "guest"}`;
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
      setMasteredIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setMasteredIds([]);
    }
  }, [storageKey]);

  const subjects = ["All", "Physics", "Chemistry", "Mathematics", "Trigonometry", "Biology", "Commerce", "Humanities"];

  const deck = useMemo(() => {
    if (subjectFilter === "All") return FLASHCARD_DECK;
    return FLASHCARD_DECK.filter((c) => c.subject.toLowerCase().includes(subjectFilter.toLowerCase()));
  }, [subjectFilter]);

  const safeIdx = index >= deck.length ? 0 : index;
  const current = deck[safeIdx] || FLASHCARD_DECK[0];
  const isMastered = masteredIds.includes(current.id);

  const toggleMastered = () => {
    soundEngine.playClick();
    setMasteredIds((prev) => {
      const next = prev.includes(current.id)
        ? prev.filter((id) => id !== current.id)
        : [...prev, current.id];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const step = (delta) => {
    soundEngine.playClick();
    setFlipped(false);
    setIndex((safeIdx + delta + deck.length) % deck.length);
  };

  return (
    <section className="flashcard-studio page-wrap" aria-labelledby="flashcard-heading">
      <div className="dashboard-section-heading">
        <div>
          <p className="eyebrow">ACTIVE RECALL · 3D MEMORY DECK</p>
          <h2 id="flashcard-heading">Flip to verify<br /><em>what stuck.</em></h2>
        </div>
        <div className="flashcard-counter-box">
          <span>{masteredIds.length} / {FLASHCARD_DECK.length} MASTERED</span>
        </div>
      </div>

      <div className="flashcard-filter-row" role="tablist" aria-label="Filter flashcards">
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            className={`resource-chip ${subjectFilter === sub ? "is-active" : ""}`}
            onClick={() => {
              soundEngine.playClick();
              setSubjectFilter(sub);
              setIndex(0);
              setFlipped(false);
            }}
          >
            {sub}
          </button>
        ))}
      </div>

      <div className="flashcard-stage-grid">
        <div className="flashcard-perspective">
          <button
            type="button"
            className={`flashcard-3d ${flipped ? "is-flipped" : ""}`}
            onClick={() => {
              soundEngine.playClick();
              setFlipped((f) => !f);
            }}
            aria-label={flipped ? "Show question front" : "Reveal answer back"}
          >
            <div className="flashcard-face flashcard-front">
              <div className="flashcard-face-top">
                <span>{current.subject}</span>
                <span>CARD {String(safeIdx + 1).padStart(2, "0")} / {String(deck.length).padStart(2, "0")}</span>
              </div>
              <strong className="flashcard-prompt">{current.prompt}</strong>
              <span className="flashcard-hint">Click card to flip for formula &amp; note ↻</span>
            </div>

            <div className="flashcard-face flashcard-back">
              <div className="flashcard-face-top">
                <span>VERIFIED RECALL</span>
                <span>{isMastered ? "MASTERED" : "IN REVIEW"}</span>
              </div>
              <strong className="flashcard-answer">{current.answer}</strong>
              <p className="flashcard-note">{current.note}</p>
              <span className="flashcard-hint">Click card to flip back ↺</span>
            </div>
          </button>
        </div>

        <Card className="flashcard-controls-card">
          <span className="eyebrow">DECK CONTROLS</span>
          <h3>{isMastered ? "Marked as mastered" : "Still sharpening"}</h3>
          <p>Active recall works best when you say the derivation or relation aloud before flipping.</p>
          <div className="flashcard-actions">
            <button type="button" className="reader-nav-btn" onClick={() => step(-1)}>
              ← Previous
            </button>
            <button type="button" className="reader-nav-btn" onClick={() => step(1)}>
              Next Card →
            </button>
          </div>
          <button
            type="button"
            className={`flashcard-mastery-btn ${isMastered ? "is-mastered" : ""}`}
            onClick={toggleMastered}
          >
            {isMastered ? "✓ Mastered (Click to Reset)" : "Mark as Mastered ✓"}
          </button>
        </Card>
      </div>
    </section>
  );
}
