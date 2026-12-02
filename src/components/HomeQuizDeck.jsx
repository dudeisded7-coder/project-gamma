import React, { useState } from "react";
import { Link } from "react-router-dom";
import { soundEngine } from "../utils/audio.js";

const QUIZ_TRACKS = [
  {
    id: "jee",
    label: "JEE Physics & Maths",
    badge: "+4 / -1 NTA",
    questions: [
      {
        topic: "Rotational Mechanics",
        q: "A solid sphere and a hollow sphere of the same mass and radius roll down an inclined plane without slipping. Which reaches the bottom first?",
        options: [
          "Solid sphere (smaller I/MR² = 2/5)",
          "Hollow sphere (larger I/MR² = 2/3)",
          "Both reach at the exact same time",
          "Depends on the mass of each sphere",
        ],
        answerIndex: 0,
        explanation:
          "Acceleration down an incline is a = g sin θ / (1 + I/MR²). Since I/MR² is 2/5 (0.4) for a solid sphere and 2/3 (0.67) for a hollow sphere, the solid sphere has greater acceleration and finishes first.",
      },
      {
        topic: "Calculus · Limits",
        q: "Evaluate the limit: lim (x → 0) [(1 - cos 2x) / x²].",
        options: ["0", "1", "2", "4"],
        answerIndex: 2,
        explanation:
          "1 - cos 2x = 2 sin²x. Thus (2 sin²x)/x² = 2 · (sin x / x)² → 2 · 1² = 2 as x → 0.",
      },
      {
        topic: "Electrostatics",
        q: "If the distance between two point charges is halved and each charge is doubled, the electrostatic force between them becomes:",
        options: ["4 times", "8 times", "16 times", "Unchanged"],
        answerIndex: 2,
        explanation:
          "By Coulomb's Law, F ∝ (q₁q₂)/r². Doubling both charges multiplies the numerator by 4, and halving r divides the denominator by 1/4, giving 4 × 4 = 16 times.",
      },
      {
        topic: "Complex Numbers",
        q: "What is the principal argument of z = -1 - i√3?",
        options: ["π/3", "2π/3", "-2π/3", "-π/3"],
        answerIndex: 2,
        explanation:
          "z lies in Quadrant III (x = -1, y = -√3). Reference angle α = tan⁻¹(√3) = π/3, so principal argument θ = -(π - π/3) = -2π/3.",
      },
    ],
  },
  {
    id: "neet",
    label: "NEET Biology & Chem",
    badge: "NCERT Line-by-Line",
    questions: [
      {
        topic: "Cell Cycle & Division",
        q: "Crossing over (recombination) between non-sister chromatids of homologous chromosomes occurs during which substage of Prophase I?",
        options: ["Leptotene", "Zygotene", "Pachytene", "Diplotene"],
        answerIndex: 2,
        explanation:
          "In NCERT Class XI Biology Ch. 10, crossing over mediated by recombinase occurs at recombination nodules during the Pachytene stage.",
      },
      {
        topic: "Human Physiology",
        q: "Which enzyme in the human stomach converts inactive pepsinogen into active pepsin?",
        options: ["Enterokinase", "Hydrochloric acid (HCl)", "Trypsin", "Rennin"],
        answerIndex: 1,
        explanation:
          "Parietal (oxyntic) cells secrete HCl (pH ~1.8), which converts proenzyme pepsinogen into active proteolytic enzyme pepsin.",
      },
      {
        topic: "Chemical Bonding",
        q: "According to VSEPR theory, what is the geometry and bond angle of SF₆?",
        options: [
          "Trigonal bipyramidal · 90° & 120°",
          "Octahedral · 90°",
          "Square planar · 90°",
          "Pentagonal planar · 72°",
        ],
        answerIndex: 1,
        explanation:
          "Sulfur in SF₆ has 6 bond pairs and 0 lone pairs (sp³d² hybridization), giving a regular octahedral geometry with all F–S–F bond angles equal to 90°.",
      },
      {
        topic: "Molecular Inheritance",
        q: "In the lac operon, what acts as the inducer that binds to and inactivates the repressor protein?",
        options: ["Glucose", "Lactose / Allolactose", "Galactose", "RNA Polymerase"],
        answerIndex: 1,
        explanation:
          "Lactose (specifically its isomer allolactose) binds to the lac repressor protein, preventing it from blocking the operator and allowing transcription.",
      },
    ],
  },
  {
    id: "trigo",
    label: "Trigonometry Sprint",
    badge: "Trigo Lab Drill",
    questions: [
      {
        topic: "Multiple Angles",
        q: "Find the exact value of sin 75° (or cos 15°).",
        options: ["(√6 + √2) / 4", "(√6 - √2) / 4", "(√3 - 1) / 2", "√3 / 2"],
        answerIndex: 0,
        explanation:
          "sin(45° + 30°) = sin 45° cos 30° + cos 45° sin 30° = (1/√2)(√3/2) + (1/√2)(1/2) = (√6 + √2)/4.",
      },
      {
        topic: "Range & Maxima",
        q: "What is the maximum value of 3 sin θ + 4 cos θ for θ ∈ ℝ?",
        options: ["4", "5", "7", "√7"],
        answerIndex: 1,
        explanation:
          "For a sin θ + b cos θ, the extreme values are ±√(a² + b²). Here √(3² + 4²) = √25 = 5.",
      },
      {
        topic: "Inverse Trigonometry",
        q: "Evaluate tan⁻¹(1) + cos⁻¹(-1/2) + sin⁻¹(-1/2).",
        options: ["π/2", "3π/4", "π", "5π/4"],
        answerIndex: 1,
        explanation:
          "tan⁻¹(1) = π/4, and using cos⁻¹(x) + sin⁻¹(x) = π/2 for x = -1/2, the sum is π/4 + π/2 = 3π/4.",
      },
      {
        topic: "Properties of Triangles",
        q: "In ΔABC, if a = 3, b = 4, and ∠C = 90°, what is the circumradius R?",
        options: ["2.0", "2.5", "3.5", "5.0"],
        answerIndex: 1,
        explanation:
          "Hypotenuse c = √(3² + 4²) = 5. In a right triangle, the circumradius R equals half the hypotenuse: c/2 = 2.5.",
      },
    ],
  },
  {
    id: "ncert",
    label: "NCERT Quick Check",
    badge: "Boards + Foundation",
    questions: [
      {
        topic: "Physics Class XI · Gravitation",
        q: "What is the escape velocity from the surface of the Earth (approx.)?",
        options: ["7.9 km/s", "9.8 km/s", "11.2 km/s", "16.4 km/s"],
        answerIndex: 2,
        explanation:
          "vₑ = √(2gR) ≈ 11.2 km/s, which is √2 times the near-Earth orbital velocity (7.9 km/s).",
      },
      {
        topic: "Chemistry Class XII · Solutions",
        q: "Which of the following is NOT a colligative property?",
        options: [
          "Osmotic pressure",
          "Elevation of boiling point",
          "Optical activity",
          "Depression of freezing point",
        ],
        answerIndex: 2,
        explanation:
          "Colligative properties depend only on the number of solute particles, not their nature. Optical activity depends on molecular chirality.",
      },
      {
        topic: "Mathematics Class XII · Matrices",
        q: "If A is a square matrix of order 3 and |A| = 5, then what is |adj A|?",
        options: ["5", "15", "25", "125"],
        answerIndex: 2,
        explanation:
          "For an n × n matrix, |adj A| = |A|^(n-1). With n = 3 and |A| = 5, |adj A| = 5² = 25.",
      },
      {
        topic: "Physics Class XII · Optics",
        q: "Which phenomenon proves the transverse nature of light waves?",
        options: ["Interference", "Diffraction", "Polarisation", "Photoelectric effect"],
        answerIndex: 2,
        explanation:
          "Interference and diffraction occur in both longitudinal and transverse waves, whereas polarisation is exclusively a property of transverse waves.",
      },
    ],
  },
];

export function HomeQuizDeck() {
  const [trackId, setTrackId] = useState("jee");
  const [qIdx, setQIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const activeTrack = QUIZ_TRACKS.find((t) => t.id === trackId) || QUIZ_TRACKS[0];
  const currentQ = activeTrack.questions[qIdx];
  const isRevealed = selectedIdx !== null;
  const isCorrect = selectedIdx === currentQ.answerIndex;

  const switchTrack = (nextId) => {
    soundEngine.playClick();
    setTrackId(nextId);
    setQIdx(0);
    setSelectedIdx(null);
  };

  const handleChoose = (idx) => {
    if (isRevealed) return;
    soundEngine.playClick();
    setSelectedIdx(idx);
    setAnsweredCount((c) => c + 1);
    if (idx === currentQ.answerIndex) {
      setScore((s) => s + 4);
      setStreak((st) => st + 1);
    } else {
      setScore((s) => s - 1);
      setStreak(0);
    }
  };

  const handleNext = () => {
    soundEngine.playClick();
    setSelectedIdx(null);
    setQIdx((i) => (i + 1) % activeTrack.questions.length);
  };

  return (
    <section className="home-quiz-section page-wrap" data-reveal>
      <div className="dashboard-section-heading">
        <div>
          <p className="eyebrow">INTERACTIVE PRACTICE ARENA · +4 / -1 SCORING</p>
          <h2>Test your instincts.<br /><em>Quick recall sprint.</em></h2>
        </div>
        <div className="home-quiz-scoreboard" aria-live="polite">
          <div className="quiz-stat-box">
            <span>SCORE</span>
            <strong>{score >= 0 ? `+${score}` : score}</strong>
          </div>
          <div className="quiz-stat-box">
            <span>STREAK</span>
            <strong>{streak}</strong>
          </div>
          <div className="quiz-stat-box">
            <span>ATTEMPTED</span>
            <strong>{answeredCount}</strong>
          </div>
        </div>
      </div>

      <div className="home-quiz-shell">
        <div className="home-quiz-tracks" role="tablist" aria-label="Quiz tracks">
          {QUIZ_TRACKS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={trackId === t.id}
              className={`home-quiz-track-btn ${trackId === t.id ? "is-active" : ""}`}
              onClick={() => switchTrack(t.id)}
            >
              <strong>{t.label}</strong>
              <small>{t.badge}</small>
            </button>
          ))}
        </div>

        <div className="home-quiz-card">
          <div className="home-quiz-card-top">
            <span className="home-quiz-topic">
              Q{qIdx + 1}/{activeTrack.questions.length} · {currentQ.topic}
            </span>
            <div className="home-quiz-dots" aria-hidden="true">
              {activeTrack.questions.map((_, i) => (
                <span key={i} className={i === qIdx ? "is-current" : ""} />
              ))}
            </div>
          </div>

          <h3 className="home-quiz-question">{currentQ.q}</h3>

          <div className="home-quiz-options">
            {currentQ.options.map((opt, idx) => {
              const chosen = selectedIdx === idx;
              const right = idx === currentQ.answerIndex;
              let stateClass = "";
              if (isRevealed) {
                if (right) stateClass = "is-correct";
                else if (chosen) stateClass = "is-wrong";
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isRevealed}
                  className={`home-quiz-option ${stateClass}`}
                  onClick={() => handleChoose(idx)}
                >
                  <span className="quiz-opt-letter">{String.fromCharCode(65 + idx)}</span>
                  <span className="quiz-opt-text">{opt}</span>
                  {isRevealed && right && <span className="quiz-opt-status">✓ Correct</span>}
                  {isRevealed && chosen && !right && <span className="quiz-opt-status">✕ Incorrect</span>}
                </button>
              );
            })}
          </div>

          {isRevealed && (
            <div className={`home-quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}>
              <div className="quiz-feedback-head">
                <strong>
                  {isCorrect ? "✓ +4 Marks · Spot on!" : "✕ -1 Mark · Review Derivation"}
                </strong>
                <button type="button" className="hero-cta quiz-next-btn" onClick={handleNext}>
                  {qIdx + 1 < activeTrack.questions.length ? "Next Question →" : "Loop Track ↻"}
                </button>
              </div>
              <p>{currentQ.explanation}</p>
            </div>
          )}

          <div className="home-quiz-footer">
            <span>Want timed full-syllabus exams or visual trigonometry drills?</span>
            <div className="home-quiz-footer-links">
              <Link to="/tests" onClick={() => soundEngine.playClick()}>Mock Test Series ↗</Link>
              <Link to="/dashboard/trigo" onClick={() => soundEngine.playClick()}>Trigo Lab by Aarush Samal (Sign in) ↗</Link>
              <Link to="/pyq" onClick={() => soundEngine.playClick()}>Past Papers (PYQs) ↗</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
