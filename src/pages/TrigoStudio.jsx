import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, Badge } from "../components/ui.jsx";
import { soundEngine } from "../utils/audio.js";

const STANDARD_ANGLES = [
  { deg: 0, rad: "0", sin: "0", cos: "1", tan: "0", csc: "Undefined", sec: "1", cot: "Undefined" },
  { deg: 30, rad: "π/6", sin: "1/2", cos: "√3/2", tan: "1/√3", csc: "2", sec: "2/√3", cot: "√3" },
  { deg: 45, rad: "π/4", sin: "1/√2", cos: "1/√2", tan: "1", csc: "√2", sec: "√2", cot: "1" },
  { deg: 60, rad: "π/3", sin: "√3/2", cos: "1/2", tan: "√3", csc: "2/√3", sec: "2", cot: "1/√3" },
  { deg: 90, rad: "π/2", sin: "1", cos: "0", tan: "Undefined", csc: "1", sec: "Undefined", cot: "0" },
  { deg: 120, rad: "2π/3", sin: "√3/2", cos: "-1/2", tan: "-√3", csc: "2/√3", sec: "-2", cot: "-1/√3" },
  { deg: 135, rad: "3π/4", sin: "1/√2", cos: "-1/√2", tan: "-1", csc: "√2", sec: "-√2", cot: "-1" },
  { deg: 150, rad: "5π/6", sin: "1/2", cos: "-√3/2", tan: "-1/√3", csc: "2", sec: "-2/√3", cot: "-√3" },
  { deg: 180, rad: "π", sin: "0", cos: "-1", tan: "0", csc: "Undefined", sec: "-1", cot: "Undefined" },
  { deg: 210, rad: "7π/6", sin: "-1/2", cos: "-√3/2", tan: "1/√3", csc: "-2", sec: "-2/√3", cot: "√3" },
  { deg: 225, rad: "5π/4", sin: "-1/√2", cos: "-1/√2", tan: "1", csc: "-√2", sec: "-√2", cot: "1" },
  { deg: 240, rad: "4π/3", sin: "-√3/2", cos: "-1/2", tan: "√3", csc: "-2/√3", sec: "-2", cot: "1/√3" },
  { deg: 270, rad: "3π/2", sin: "-1", cos: "0", tan: "Undefined", csc: "-1", sec: "Undefined", cot: "0" },
  { deg: 300, rad: "5π/3", sin: "-√3/2", cos: "1/2", tan: "-√3", csc: "-2/√3", sec: "2", cot: "-1/√3" },
  { deg: 315, rad: "7π/4", sin: "-1/√2", cos: "1/√2", tan: "-1", csc: "-√2", sec: "√2", cot: "-1" },
  { deg: 330, rad: "11π/6", sin: "-1/2", cos: "√3/2", tan: "-1/√3", csc: "-2", sec: "2/√3", cot: "-√3" },
  { deg: 360, rad: "2π", sin: "0", cos: "1", tan: "0", csc: "Undefined", sec: "1", cot: "Undefined" },
];

const FORMULA_CATEGORIES = [
  {
    category: "Fundamental & Pythagorean",
    items: [
      { name: "First Pythagorean Identity", formula: "sin²θ + cos²θ = 1", note: "Valid for all real θ" },
      { name: "Second Pythagorean Identity", formula: "1 + tan²θ = sec²θ", note: "θ ≠ (2n+1)π/2" },
      { name: "Third Pythagorean Identity", formula: "1 + cot²θ = cosec²θ", note: "θ ≠ nπ" },
      { name: "Reciprocal Relations", formula: "cosec θ = 1/sin θ · sec θ = 1/cos θ · cot θ = 1/tan θ", note: "Standard definitions" },
      { name: "Quotient Relations", formula: "tan θ = sin θ / cos θ · cot θ = cos θ / sin θ", note: "Core definitions" },
    ],
  },
  {
    category: "Compound Angles (Addition / Subtraction)",
    items: [
      { name: "Sine Addition", formula: "sin(A + B) = sin A cos B + cos A sin B", note: "JEE & NEET staple" },
      { name: "Sine Subtraction", formula: "sin(A - B) = sin A cos B - cos A sin B", note: "High yield" },
      { name: "Cosine Addition", formula: "cos(A + B) = cos A cos B - sin A sin B", note: "Sign flips!" },
      { name: "Cosine Subtraction", formula: "cos(A - B) = cos A cos B + sin A sin B", note: "Sign flips!" },
      { name: "Tangent Addition", formula: "tan(A + B) = (tan A + tan B) / (1 - tan A tan B)", note: "Denominator 1 - tan A tan B" },
      { name: "Tangent Subtraction", formula: "tan(A - B) = (tan A - tan B) / (1 + tan A tan B)", note: "Denominator 1 + tan A tan B" },
    ],
  },
  {
    category: "Multiple & Sub-multiple Angles",
    items: [
      { name: "Sin 2A (Double Angle)", formula: "sin 2A = 2 sin A cos A = (2 tan A) / (1 + tan²A)", note: "Both forms vital for integration" },
      { name: "Cos 2A (Four Forms)", formula: "cos 2A = cos²A - sin²A = 2cos²A - 1 = 1 - 2sin²A = (1 - tan²A)/(1 + tan²A)", note: "Power reducing staple" },
      { name: "Tan 2A", formula: "tan 2A = (2 tan A) / (1 - tan²A)", note: "Useful in limits and derivatives" },
      { name: "Sin 3A (Triple Angle)", formula: "sin 3A = 3 sin A - 4 sin³A", note: "Remember: 34 with cube on 4" },
      { name: "Cos 3A (Triple Angle)", formula: "cos 3A = 4 cos³A - 3 cos A", note: "Remember: 43 with cube on 4" },
      { name: "Tan 3A", formula: "tan 3A = (3 tan A - tan³A) / (1 - 3 tan²A)", note: "JEE Advanced favorite" },
    ],
  },
  {
    category: "Transformation (Product to Sum & Sum to Product)",
    items: [
      { name: "2 sin A cos B", formula: "2 sin A cos B = sin(A + B) + sin(A - B)", note: "Convert product to sum" },
      { name: "2 cos A sin B", formula: "2 cos A sin B = sin(A + B) - sin(A - B)", note: "Convert product to difference" },
      { name: "2 cos A cos B", formula: "2 cos A cos B = cos(A + B) + cos(A - B)", note: "Cosine sum" },
      { name: "2 sin A sin B", formula: "2 sin A sin B = cos(A - B) - cos(A + B)", note: "Notice cos(A-B) comes first!" },
      { name: "C-D Formula (sin C + sin D)", formula: "sin C + sin D = 2 sin((C+D)/2) cos((C-D)/2)", note: "Essential in algebra" },
      { name: "C-D Formula (cos C - cos D)", formula: "cos C - cos D = -2 sin((C+D)/2) sin((C-D)/2)", note: "Minus sign or (D-C)" },
    ],
  },
  {
    category: "Properties of Triangles, Inverse & General Solutions",
    items: [
      { name: "Sine Rule", formula: "a / sin A = b / sin B = c / sin C = 2R", note: "R = circumradius of ΔABC" },
      { name: "Cosine Rule", formula: "cos A = (b² + c² - a²) / (2bc)", note: "Finds any angle from 3 sides" },
      { name: "Sin General Solution", formula: "sin θ = sin α ⟹ θ = nπ + (-1)ⁿ α, n ∈ ℤ", note: "Odd/even parity" },
      { name: "Cos General Solution", formula: "cos θ = cos α ⟹ θ = 2nπ ± α, n ∈ ℤ", note: "Symmetric about x-axis" },
      { name: "Tan General Solution", formula: "tan θ = tan α ⟹ θ = nπ + α, n ∈ ℤ", note: "Period is π" },
      { name: "Co-function Inverse Sum", formula: "sin⁻¹x + cos⁻¹x = π/2 · tan⁻¹x + cot⁻¹x = π/2 · sec⁻¹x + cosec⁻¹x = π/2", note: "For valid domains" },
      { name: "Tan Inverse Addition", formula: "tan⁻¹x + tan⁻¹y = tan⁻¹((x + y)/(1 - xy)) (if xy < 1)", note: "Check xy < 1 boundary condition!" },
    ],
  },
];

const QUIZ_QUESTIONS = [
  {
    question: "What is the exact value of sin(15°) [or sin(π/12)]?",
    options: ["(√6 - √2)/4", "(√6 + √2)/4", "(√3 - 1)/2√2", "Both A and C are correct"],
    answerIndex: 3,
    explanation: "sin(15°) = sin(45° - 30°) = sin 45° cos 30° - cos 45° sin 30° = (√6 - √2)/4, which equals (√3 - 1)/(2√2).",
  },
  {
    question: "If sin θ + cosec θ = 2, what is the value of sin¹⁰θ + cosec¹⁰θ?",
    options: ["2", "10", "20", "2¹⁰"],
    answerIndex: 0,
    explanation: "sin θ + 1/sin θ = 2 gives (sin θ - 1)² = 0 ⟹ sin θ = 1. Thus 1¹⁰ + 1¹⁰ = 2.",
  },
  {
    question: "What is the general solution of cos θ = 0?",
    options: ["nπ", "2nπ", "(2n + 1)π/2", "(n + 1/2)π"],
    answerIndex: 2,
    explanation: "Cosine vanishes at all odd multiples of π/2, given by (2n + 1)π/2 for n ∈ ℤ.",
  },
  {
    question: "Which of the following is equivalent to cos 2θ?",
    options: ["2cos²θ - 1", "1 - 2sin²θ", "(1 - tan²θ)/(1 + tan²θ)", "All of the above"],
    answerIndex: 3,
    explanation: "cos 2θ has 4 standard identities: cos²θ - sin²θ, 2cos²θ - 1, 1 - 2sin²θ, and (1 - tan²θ)/(1 + tan²θ).",
  },
  {
    question: "In any triangle ABC, the Sine Rule states that:",
    options: ["a/sin A = b/sin B = c/sin C = 2R", "a/cos A = b/cos B = c/cos C", "a² = b² + c² - 2bc cos A", "Δ = abc/2R"],
    answerIndex: 0,
    explanation: "The Sine Rule relates side lengths to the sines of opposite angles: a/sin A = b/sin B = c/sin C = 2R.",
  },
  {
    question: "What is the period of f(x) = 3 sin(4x - π/3) + 2?",
    options: ["π/4", "π/2", "π", "2π"],
    answerIndex: 1,
    explanation: "For A sin(Bx + C) + D, the fundamental period is 2π / |B|. Here 2π / 4 = π/2.",
  },
  {
    question: "What is the value of tan 1° · tan 2° · tan 3° · … · tan 89°?",
    options: ["0", "1/2", "1", "89"],
    answerIndex: 2,
    explanation: "Pair tan θ · tan(90° - θ) = tan θ · cot θ = 1 for θ = 1°..44°, leaving tan 45° = 1. Product = 1.",
  },
  {
    question: "If sin θ = -1/2 and tan θ > 0, in which quadrant does θ lie?",
    options: ["Quadrant I", "Quadrant II", "Quadrant III", "Quadrant IV"],
    answerIndex: 2,
    explanation: "By ASTC, sin θ is negative in Quadrants III & IV, while tan θ is positive in Quadrants I & III. Only Quadrant III satisfies both.",
  },
  {
    question: "The maximum value of 5 cos θ + 12 sin θ + 3 is:",
    options: ["13", "16", "17", "20"],
    answerIndex: 1,
    explanation: "Max(5 cos θ + 12 sin θ) = √(5² + 12²) = 13. Adding 3 gives 13 + 3 = 16.",
  },
  {
    question: "In ΔABC with sides a = 5, b = 6, c = 7, what is cos C?",
    options: ["1/5", "5/7", "2/5", "19/35"],
    answerIndex: 0,
    explanation: "By Cosine Rule: cos C = (a² + b² - c²)/(2ab) = (25 + 36 - 49)/(2·5·6) = 12/60 = 1/5.",
  },
];

const TRIGO_DPSGV_PAGES = [
  { id: "home", label: "Trigo.DPSGV Home", url: "https://trigo-aarush.netlify.app/trigo.dpsgv/" },
  { id: "calc", label: "Calculators Suite", url: "https://trigo-aarush.netlify.app/trigo.dpsgv/trigo.dpsgv-calculators" },
  { id: "lessons", label: "Interactive Lessons", url: "https://trigo-aarush.netlify.app/trigo.dpsgv/trigo.dpsgv-lessons" },
  { id: "courses", label: "Structured Courses", url: "https://trigo-aarush.netlify.app/trigo.dpsgv/trigo.dpsgv-courses" },
];

export function TrigoStudio() {
  const [angleDeg, setAngleDeg] = useState(45);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState("circle"); // circle | solver | formulas | quiz | dpsgv
  const [formulaSearch, setFormulaSearch] = useState("");
  const [copiedFormula, setCopiedFormula] = useState(null);

  // Wave Transformer state
  const [waveFn, setWaveFn] = useState("sin"); // sin | cos
  const [ampA, setAmpA] = useState(1);
  const [freqB, setFreqB] = useState(1);
  const [phaseC, setPhaseC] = useState(0);
  const [shiftD, setShiftD] = useState(0);

  // Right-Triangle SOHCAHTOA Solver state
  const [rtAdj, setRtAdj] = useState(4);
  const [rtOpp, setRtOpp] = useState(3);

  // General Triangle (Law of Sines/Cosines) SSS Solver state
  const [triA, setTriA] = useState(5);
  const [triB, setTriB] = useState(6);
  const [triC, setTriC] = useState(7);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Trigo.DPSGV subpage state
  const [dpsgvUrl, setDpsgvUrl] = useState(TRIGO_DPSGV_PAGES[0].url);

  // SVG Drag state
  const svgRef = useRef(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (!isPlaying) return undefined;
    let frameId;
    let lastTime = performance.now();
    const tick = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setAngleDeg((prev) => {
        const next = (prev + dt * 42) % 360;
        return Math.round(next);
      });
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying]);

  const updateAngleFromPointer = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = cy - clientY; // SVG y grows down
    let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    if (deg < 0) deg += 360;
    setAngleDeg(deg);
  };

  const angleRad = (angleDeg * Math.PI) / 180;
  const sinVal = Math.sin(angleRad);
  const cosVal = Math.cos(angleRad);
  const tanVal = Math.abs(cosVal) < 1e-6 ? null : Math.tan(angleRad);
  const cscVal = Math.abs(sinVal) < 1e-6 ? null : 1 / sinVal;
  const secVal = Math.abs(cosVal) < 1e-6 ? null : 1 / cosVal;
  const cotVal = Math.abs(sinVal) < 1e-6 ? null : cosVal / sinVal;

  const standardMatch = STANDARD_ANGLES.find((a) => a.deg === angleDeg);

  // Quadrant & ASTC info
  const quadrantInfo = useMemo(() => {
    if (angleDeg === 0 || angleDeg === 360) return { label: "Positive X-Axis", astc: "cos θ = 1, sin θ = 0" };
    if (angleDeg === 90) return { label: "Positive Y-Axis", astc: "sin θ = 1, tan θ → ∞" };
    if (angleDeg === 180) return { label: "Negative X-Axis", astc: "cos θ = -1, sin θ = 0" };
    if (angleDeg === 270) return { label: "Negative Y-Axis", astc: "sin θ = -1, tan θ → ∞" };
    if (angleDeg < 90) return { label: "Quadrant I (+, +)", astc: "ASTC: ALL positive" };
    if (angleDeg < 180) return { label: "Quadrant II (-, +)", astc: "ASTC: SIN & COSEC positive" };
    if (angleDeg < 270) return { label: "Quadrant III (-, -)", astc: "ASTC: TAN & COT positive" };
    return { label: "Quadrant IV (+, -)", astc: "ASTC: COS & SEC positive" };
  }, [angleDeg]);

  // Live Synchronized Sine & Cosine path for 0..360 deg
  const syncWavePaths = useMemo(() => {
    const sinPts = [];
    const cosPts = [];
    for (let deg = 0; deg <= 360; deg += 4) {
      const x = (deg / 360) * 360;
      const rad = (deg * Math.PI) / 180;
      sinPts.push(`${deg === 0 ? "M" : "L"} ${x.toFixed(1)} ${(50 - Math.sin(rad) * 38).toFixed(1)}`);
      cosPts.push(`${deg === 0 ? "M" : "L"} ${x.toFixed(1)} ${(50 - Math.cos(rad) * 38).toFixed(1)}`);
    }
    return { sinPath: sinPts.join(" "), cosPath: cosPts.join(" ") };
  }, []);

  // Custom Wave Lab path y = A fn(Bx + C) + D over [-2π, 2π]
  const customWavePath = useMemo(() => {
    const pts = [];
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 4 * Math.PI - 2 * Math.PI; // -2π to 2π
      const val =
        (waveFn === "sin" ? Math.sin(freqB * t + (phaseC * Math.PI) / 180) : Math.cos(freqB * t + (phaseC * Math.PI) / 180)) *
          ampA +
        shiftD;
      const x = (i / steps) * 480;
      const y = 90 - val * 22;
      pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }, [waveFn, ampA, freqB, phaseC, shiftD]);

  // Right Triangle Derived Metrics
  const rtHyp = Math.sqrt(rtAdj * rtAdj + rtOpp * rtOpp);
  const rtThetaDeg = rtHyp > 0 ? (Math.atan2(rtOpp, rtAdj) * 180) / Math.PI : 0;
  const rtArea = 0.5 * rtAdj * rtOpp;

  // General Triangle Solver (SSS)
  const sssResult = useMemo(() => {
    const a = Number(triA);
    const b = Number(triB);
    const c = Number(triC);
    if (!(a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a)) {
      return { valid: false };
    }
    const cosA = (b * b + c * c - a * a) / (2 * b * c);
    const cosB = (a * a + c * c - b * b) / (2 * a * c);
    const cosC = (a * a + b * b - c * c) / (2 * a * b);
    const A = (Math.acos(Math.min(1, Math.max(-1, cosA))) * 180) / Math.PI;
    const B = (Math.acos(Math.min(1, Math.max(-1, cosB))) * 180) / Math.PI;
    const C = (Math.acos(Math.min(1, Math.max(-1, cosC))) * 180) / Math.PI;
    const s = (a + b + c) / 2;
    const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
    const R = (a * b * c) / (4 * area);
    const r = area / s;
    const maxAngle = Math.max(A, B, C);
    const kind = Math.abs(maxAngle - 90) < 0.05 ? "Right-Angled" : maxAngle > 90 ? "Obtuse" : "Acute";
    return { valid: true, A, B, C, area, R, r, s, kind };
  }, [triA, triB, triC]);

  const handleCopy = (formula) => {
    soundEngine.playClick();
    navigator.clipboard.writeText(formula).catch(() => {});
    setCopiedFormula(formula);
    setTimeout(() => setCopiedFormula(null), 2000);
  };

  const handleOptionSelect = (idx) => {
    if (showAnswer) return;
    soundEngine.playClick();
    setSelectedOption(idx);
    setShowAnswer(true);
    if (idx === QUIZ_QUESTIONS[quizIndex].answerIndex) {
      setQuizScore((s) => s + 1);
    }
  };

  const nextQuiz = () => {
    soundEngine.playClick();
    if (quizIndex < QUIZ_QUESTIONS.length - 1) {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
      setShowAnswer(false);
    } else {
      setQuizIndex(0);
      setSelectedOption(null);
      setShowAnswer(false);
      setQuizScore(0);
    }
  };

  const filteredFormulas = useMemo(() => {
    const q = formulaSearch.trim().toLowerCase();
    if (!q) return FORMULA_CATEGORIES;
    return FORMULA_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (it) => it.name.toLowerCase().includes(q) || it.formula.toLowerCase().includes(q) || it.note.toLowerCase().includes(q),
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [formulaSearch]);

  return (
    <section className="page-wrap trigo-studio-page" data-reveal>
      <div className="section-inner">
        {/* Header HUD */}
        <div className="dashboard-section-heading">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px", flexWrap: "wrap" }}>
              <span className="eyebrow" style={{ margin: 0 }}>TRIGO LAB &amp; TRIGO.DPSGV · BY AARUSH SAMAL</span>
              <Badge variant="accent">WORKSPACE LAB</Badge>
            </div>
            <h1>Visual Trigonometry &amp;<br /><em>Interactive Lab.</em></h1>
            <p>
              Built by <strong>Aarush Samal</strong> (<a href="https://trigo-aarush.netlify.app/trigo.dpsgv/" target="_blank" rel="noopener noreferrer">trigo.dpsgv</a>) and integrated inside <strong>Study Shelf</strong> (by Tanush Saha). Drag the unit-circle vector, inspect waveforms, solve triangles, or open the embedded portal.
            </p>
          </div>
          <a
            href="https://trigo-aarush.netlify.app/trigo.dpsgv/"
            target="_blank"
            rel="noopener noreferrer"
            className="hero-cta"
            style={{ whiteSpace: "nowrap" }}
            onClick={() => soundEngine.playClick()}
          >
            Open trigo.dpsgv by Aarush Samal ↗
          </a>
        </div>

        {/* Crisp Segmented Tab Bar */}
        <div className="trigo-segmented-bar" role="tablist" aria-label="Trigonometry Lab Modes">
          {[
            { id: "circle", label: "01 · Unit Circle & Waves" },
            { id: "solver", label: "02 · Triangle & SOHCAHTOA Solver" },
            { id: "formulas", label: "03 · Wave Lab & Identities" },
            { id: "quiz", label: `04 · Speed Quiz (${quizScore}/${QUIZ_QUESTIONS.length})` },
            { id: "dpsgv", label: "05 · trigo.dpsgv Portal (Aarush Samal)" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`trigo-seg-btn ${activeTab === tab.id ? "is-active" : ""}`}
              onClick={() => { soundEngine.playClick(); setActiveTab(tab.id); }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Interactive Unit Circle + Synchronized Waveforms + All 6 Ratios */}
        {activeTab === "circle" && (
          <div className="trigo-circle-grid">
            <Card className="unit-circle-card trigo-panel-card">
              <div className="trigo-panel-head">
                <div>
                  <span className="eyebrow">DRAG VECTOR OR ANIMATE (R = 1)</span>
                  <div className="trigo-angle-readout">
                    θ = {angleDeg}° · {standardMatch ? standardMatch.rad : `${((angleDeg * Math.PI) / 180).toFixed(3)} rad`}
                  </div>
                </div>
                <button
                  type="button"
                  className={`trigo-play-btn ${isPlaying ? "is-playing" : ""}`}
                  onClick={() => { soundEngine.playClick(); setIsPlaying((p) => !p); }}
                >
                  {isPlaying ? "❚❚ Pause Sweep" : "▶ Animate Sweep"}
                </button>
              </div>

              <div className="trigo-svg-stage">
                <svg
                  ref={svgRef}
                  viewBox="-145 -145 290 290"
                  className="trigo-unit-svg"
                  onPointerDown={(e) => {
                    isDraggingRef.current = true;
                    setIsPlaying(false);
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateAngleFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingRef.current) return;
                    updateAngleFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => { isDraggingRef.current = false; }}
                >
                  {/* Quadrant subtle ASTC markers */}
                  <text x="64" y="-64" className="trigo-quad-label">I · ALL+</text>
                  <text x="-112" y="-64" className="trigo-quad-label">II · SIN+</text>
                  <text x="-112" y="76" className="trigo-quad-label">III · TAN+</text>
                  <text x="64" y="76" className="trigo-quad-label">IV · COS+</text>

                  <line x1="-130" y1="0" x2="130" y2="0" stroke="var(--line)" strokeWidth="1.5" />
                  <line x1="0" y1="-130" x2="0" y2="130" stroke="var(--line)" strokeWidth="1.5" />
                  <circle cx="0" cy="0" r="100" fill="none" stroke="rgba(215,173,120,0.45)" strokeWidth="2" strokeDasharray="4 4" />

                  {/* Angle Sector Arc */}
                  {angleDeg > 0 && angleDeg < 360 && (
                    <path
                      d={`M 26 0 A 26 26 0 ${angleDeg > 180 ? 1 : 0} 0 ${26 * cosVal} ${-26 * sinVal}`}
                      fill="rgba(215,173,120,0.2)"
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                    />
                  )}

                  {/* Triangle fill */}
                  <polygon
                    points={`0,0 ${(100 * cosVal).toFixed(2)},0 ${(100 * cosVal).toFixed(2)},${(-100 * sinVal).toFixed(2)}`}
                    fill="rgba(56, 189, 248, 0.1)"
                  />

                  {/* Cosine projection */}
                  <line x1="0" y1="0" x2={100 * cosVal} y2="0" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                  {/* Sine projection */}
                  <line x1={100 * cosVal} y1="0" x2={100 * cosVal} y2={-100 * sinVal} stroke="#22c55e" strokeWidth="3.5" strokeLinecap="round" />
                  {/* Radius Hypotenuse */}
                  <line x1="0" y1="0" x2={100 * cosVal} y2={-100 * sinVal} stroke="#38bdf8" strokeWidth="2.5" />

                  {/* Draggable Handle */}
                  <circle
                    cx={100 * cosVal}
                    cy={-100 * sinVal}
                    r="8"
                    fill="#ffffff"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    style={{ cursor: "grab" }}
                  />

                  <text x="108" y="13" fill="var(--muted)" fontSize="9.5" fontFamily="monospace">cos θ</text>
                  <text x="6" y="-122" fill="var(--muted)" fontSize="9.5" fontFamily="monospace">sin θ</text>
                </svg>
              </div>

              <div style={{ marginTop: "1rem" }}>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={angleDeg}
                  onChange={(e) => { setIsPlaying(false); setAngleDeg(Number(e.target.value)); }}
                  style={{ width: "100%", accentColor: "var(--accent)" }}
                  aria-label="Adjust angle in degrees"
                />
                <div className="trigo-angle-presets">
                  {[0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      className={`trigo-preset-btn ${angleDeg === deg ? "is-active" : ""}`}
                      onClick={() => { soundEngine.playClick(); setIsPlaying(false); setAngleDeg(deg); }}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Right Column: All 6 Ratios + Live Synchronized Waveforms */}
            <div className="trigo-telemetry-col">
              <Card className="trigo-panel-card">
                <div className="trigo-panel-head">
                  <span className="eyebrow">ALL 6 TRIGONOMETRIC RATIOS</span>
                  <span className="trigo-astc-badge">{quadrantInfo.label} · {quadrantInfo.astc}</span>
                </div>
                <div className="trigo-ratios-grid">
                  <div className="trigo-ratio-box is-sin">
                    <small>sin θ (y)</small>
                    <strong>{standardMatch ? standardMatch.sin : sinVal.toFixed(4)}</strong>
                  </div>
                  <div className="trigo-ratio-box is-cos">
                    <small>cos θ (x)</small>
                    <strong>{standardMatch ? standardMatch.cos : cosVal.toFixed(4)}</strong>
                  </div>
                  <div className="trigo-ratio-box is-tan">
                    <small>tan θ (y/x)</small>
                    <strong>{standardMatch ? standardMatch.tan : tanVal !== null ? tanVal.toFixed(4) : "Undefined"}</strong>
                  </div>
                  <div className="trigo-ratio-box">
                    <small>cosec θ (1/sin)</small>
                    <strong>{standardMatch ? standardMatch.csc : cscVal !== null ? cscVal.toFixed(4) : "Undefined"}</strong>
                  </div>
                  <div className="trigo-ratio-box">
                    <small>sec θ (1/cos)</small>
                    <strong>{standardMatch ? standardMatch.sec : secVal !== null ? secVal.toFixed(4) : "Undefined"}</strong>
                  </div>
                  <div className="trigo-ratio-box">
                    <small>cot θ (x/y)</small>
                    <strong>{standardMatch ? standardMatch.cot : cotVal !== null ? cotVal.toFixed(4) : "Undefined"}</strong>
                  </div>
                </div>
              </Card>

              {/* Live Synchronized Waveforms */}
              <Card className="trigo-panel-card">
                <div className="trigo-panel-head">
                  <span className="eyebrow">SYNCHRONIZED WAVE PLOTTER (0° → 360°)</span>
                  <span className="trigo-wave-legend">
                    <i style={{ color: "#22c55e" }}>― sin θ</i> &nbsp;
                    <i style={{ color: "#f59e0b" }}>― cos θ</i>
                  </span>
                </div>
                <svg viewBox="0 0 360 100" className="trigo-sync-wave-svg">
                  <line x1="0" y1="50" x2="360" y2="50" stroke="var(--line)" strokeWidth="1" />
                  <line x1="90" y1="6" x2="90" y2="94" stroke="var(--line)" strokeDasharray="3 3" />
                  <line x1="180" y1="6" x2="180" y2="94" stroke="var(--line)" strokeDasharray="3 3" />
                  <line x1="270" y1="6" x2="270" y2="94" stroke="var(--line)" strokeDasharray="3 3" />
                  <path d={syncWavePaths.cosPath} fill="none" stroke="#f59e0b" strokeWidth="2" opacity="0.85" />
                  <path d={syncWavePaths.sinPath} fill="none" stroke="#22c55e" strokeWidth="2.4" />
                  <line x1={angleDeg} y1="4" x2={angleDeg} y2="96" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="3 2" />
                  <circle cx={angleDeg} cy={50 - sinVal * 38} r="4" fill="#22c55e" stroke="#fff" strokeWidth="1.5" />
                  <circle cx={angleDeg} cy={50 - cosVal * 38} r="4" fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
                </svg>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: Triangle & SOHCAHTOA Solver */}
        {activeTab === "solver" && (
          <div className="trigo-solver-grid">
            {/* Right Triangle SOHCAHTOA & Pythagoras */}
            <Card className="trigo-panel-card">
              <div className="trigo-panel-head">
                <div>
                  <span className="eyebrow">CALCULATOR 01 · RIGHT TRIANGLE &amp; PYTHAGOREAN SOLVER</span>
                  <h2 style={{ margin: "4px 0 0", fontSize: "1.35rem" }}>SOHCAHTOA Live Triangle</h2>
                </div>
                <a
                  href="https://trigo-aarush.netlify.app/trigo.dpsgv/trigo.dpsgv-calculators"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="trigo-inline-link"
                >
                  Open Trigo.DPSGV Calculators ↗
                </a>
              </div>

              <div className="trigo-solver-inputs">
                <label>
                  <span>Opposite Side (a)</span>
                  <input
                    type="number"
                    min="0.1"
                    max="100"
                    step="0.5"
                    value={rtOpp}
                    onChange={(e) => setRtOpp(Math.max(0.1, Number(e.target.value) || 0.1))}
                  />
                </label>
                <label>
                  <span>Adjacent Side (b)</span>
                  <input
                    type="number"
                    min="0.1"
                    max="100"
                    step="0.5"
                    value={rtAdj}
                    onChange={(e) => setRtAdj(Math.max(0.1, Number(e.target.value) || 0.1))}
                  />
                </label>
              </div>

              <div className="trigo-rt-visual">
                <svg viewBox="0 0 260 150" style={{ width: "100%", maxWidth: "320px", height: "auto" }}>
                  {(() => {
                    const maxDim = Math.max(rtAdj, rtOpp, 1);
                    const w = Math.max(36, (rtAdj / maxDim) * 160);
                    const h = Math.max(28, (rtOpp / maxDim) * 105);
                    const x0 = 40;
                    const y0 = 126;
                    return (
                      <>
                        <polygon
                          points={`${x0},${y0} ${x0 + w},${y0} ${x0 + w},${y0 - h}`}
                          fill="rgba(215, 173, 120, 0.14)"
                          stroke="var(--accent)"
                          strokeWidth="2.5"
                        />
                        <rect x={x0 + w - 10} y={y0 - 10} width="10" height="10" fill="none" stroke="var(--muted)" strokeWidth="1.2" />
                        <text x={x0 + w / 2} y={y0 + 16} textAnchor="middle" fill="var(--ink)" fontSize="10" fontFamily="monospace">
                          Adj b = {rtAdj}
                        </text>
                        <text x={x0 + w + 8} y={y0 - h / 2} fill="#22c55e" fontSize="10" fontFamily="monospace">
                          Opp a = {rtOpp}
                        </text>
                        <text x={x0 + w / 2 - 14} y={y0 - h / 2 - 8} fill="#38bdf8" fontSize="10" fontFamily="monospace">
                          Hyp c = {rtHyp.toFixed(2)}
                        </text>
                        <text x={x0 + 18} y={y0 - 6} fill="var(--accent)" fontSize="9.5" fontFamily="monospace">
                          θ={rtThetaDeg.toFixed(1)}°
                        </text>
                      </>
                    );
                  })()}
                </svg>
              </div>

              <div className="trigo-ratios-grid">
                <div className="trigo-ratio-box">
                  <small>Hypotenuse c = √(a² + b²)</small>
                  <strong>{rtHyp.toFixed(3)}</strong>
                </div>
                <div className="trigo-ratio-box">
                  <small>Angle θ (Opposite a)</small>
                  <strong>{rtThetaDeg.toFixed(2)}°</strong>
                </div>
                <div className="trigo-ratio-box">
                  <small>Angle φ = 90° - θ</small>
                  <strong>{(90 - rtThetaDeg).toFixed(2)}°</strong>
                </div>
                <div className="trigo-ratio-box">
                  <small>sin θ = a / c</small>
                  <strong>{(rtOpp / rtHyp).toFixed(4)}</strong>
                </div>
                <div className="trigo-ratio-box">
                  <small>cos θ = b / c</small>
                  <strong>{(rtAdj / rtHyp).toFixed(4)}</strong>
                </div>
                <div className="trigo-ratio-box">
                  <small>Area = ½ab</small>
                  <strong>{rtArea.toFixed(2)} sq u</strong>
                </div>
              </div>
            </Card>

            {/* Law of Sines & Cosines General Triangle Solver */}
            <Card className="trigo-panel-card">
              <div className="trigo-panel-head">
                <div>
                  <span className="eyebrow">CALCULATOR 02 · GENERAL TRIANGLE SOLVER (SSS)</span>
                  <h2 style={{ margin: "4px 0 0", fontSize: "1.35rem" }}>Law of Sines &amp; Cosines</h2>
                </div>
                <Badge variant="accent">{sssResult.valid ? sssResult.kind : "Invalid Sides"}</Badge>
              </div>

              <div className="trigo-solver-inputs is-three">
                <label>
                  <span>Side a</span>
                  <input type="number" min="0.5" step="0.5" value={triA} onChange={(e) => setTriA(e.target.value)} />
                </label>
                <label>
                  <span>Side b</span>
                  <input type="number" min="0.5" step="0.5" value={triB} onChange={(e) => setTriB(e.target.value)} />
                </label>
                <label>
                  <span>Side c</span>
                  <input type="number" min="0.5" step="0.5" value={triC} onChange={(e) => setTriC(e.target.value)} />
                </label>
              </div>

              {sssResult.valid ? (
                <>
                  <div className="trigo-ratios-grid" style={{ marginTop: "1rem" }}>
                    <div className="trigo-ratio-box">
                      <small>∠A (opposite a)</small>
                      <strong>{sssResult.A.toFixed(2)}°</strong>
                    </div>
                    <div className="trigo-ratio-box">
                      <small>∠B (opposite b)</small>
                      <strong>{sssResult.B.toFixed(2)}°</strong>
                    </div>
                    <div className="trigo-ratio-box">
                      <small>∠C (opposite c)</small>
                      <strong>{sssResult.C.toFixed(2)}°</strong>
                    </div>
                    <div className="trigo-ratio-box">
                      <small>Area Δ (Heron)</small>
                      <strong>{sssResult.area.toFixed(3)}</strong>
                    </div>
                    <div className="trigo-ratio-box">
                      <small>Circumradius R = abc/4Δ</small>
                      <strong>{sssResult.R.toFixed(3)}</strong>
                    </div>
                    <div className="trigo-ratio-box">
                      <small>Inradius r = Δ/s</small>
                      <strong>{sssResult.r.toFixed(3)}</strong>
                    </div>
                  </div>
                  <p className="trigo-solver-note">
                    Verified: ∠A + ∠B + ∠C = {(sssResult.A + sssResult.B + sssResult.C).toFixed(1)}° · Sine Ratio 2R = {(2 * sssResult.R).toFixed(3)}.
                  </p>
                </>
              ) : (
                <div className="trigo-invalid-box">
                  Triangle inequality violated: the sum of any two sides must exceed the third side (a + b &gt; c).
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TAB 3: Wave Lab & Identities Vault */}
        {activeTab === "formulas" && (
          <div className="trigo-formulas-vault">
            {/* Interactive Wave Transformer */}
            <Card className="trigo-panel-card" style={{ marginBottom: "2rem" }}>
              <div className="trigo-panel-head">
                <div>
                  <span className="eyebrow">INTERACTIVE WAVE TRANSFORMER</span>
                  <h2 style={{ margin: "4px 0 0", fontSize: "1.3rem" }}>
                    y = {ampA} {waveFn}({freqB}x {phaseC >= 0 ? `+ ${phaseC}°` : `- ${Math.abs(phaseC)}°`}) {shiftD >= 0 ? `+ ${shiftD}` : `- ${Math.abs(shiftD)}`}
                  </h2>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className={`trigo-preset-btn ${waveFn === "sin" ? "is-active" : ""}`}
                    onClick={() => setWaveFn("sin")}
                  >
                    sin(x)
                  </button>
                  <button
                    type="button"
                    className={`trigo-preset-btn ${waveFn === "cos" ? "is-active" : ""}`}
                    onClick={() => setWaveFn("cos")}
                  >
                    cos(x)
                  </button>
                </div>
              </div>

              <div className="trigo-wave-grid">
                <svg viewBox="0 0 480 180" className="trigo-custom-wave-svg">
                  <line x1="0" y1="90" x2="480" y2="90" stroke="var(--line)" strokeWidth="1.2" />
                  <line x1="240" y1="8" x2="240" y2="172" stroke="var(--line)" strokeWidth="1.2" />
                  <path d={customWavePath} fill="none" stroke="var(--accent)" strokeWidth="2.6" />
                </svg>
                <div className="trigo-wave-controls">
                  <label>
                    <span>Amplitude A = {ampA}</span>
                    <input type="range" min="0.5" max="3" step="0.5" value={ampA} onChange={(e) => setAmpA(Number(e.target.value))} />
                  </label>
                  <label>
                    <span>Frequency B = {freqB} (Period = {(360 / freqB).toFixed(0)}°)</span>
                    <input type="range" min="0.5" max="4" step="0.5" value={freqB} onChange={(e) => setFreqB(Number(e.target.value))} />
                  </label>
                  <label>
                    <span>Phase Shift C = {phaseC}°</span>
                    <input type="range" min="-180" max="180" step="15" value={phaseC} onChange={(e) => setPhaseC(Number(e.target.value))} />
                  </label>
                  <label>
                    <span>Vertical Shift D = {shiftD} (Range [{shiftD - ampA}, {shiftD + ampA}])</span>
                    <input type="range" min="-2" max="2" step="0.5" value={shiftD} onChange={(e) => setShiftD(Number(e.target.value))} />
                  </label>
                </div>
              </div>
            </Card>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
              <input
                type="search"
                value={formulaSearch}
                onChange={(e) => setFormulaSearch(e.target.value)}
                placeholder="Search identity, formula, or theorem (e.g. sin 2A, Sine Rule, inverse)..."
                className="trigo-search-input"
              />
              {copiedFormula && (
                <span style={{ color: "#22c55e", fontFamily: "var(--mono)", fontSize: "0.82rem" }}>
                  ✓ Copied to clipboard
                </span>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {filteredFormulas.map((cat) => (
                <div key={cat.category}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1rem" }}>
                    <h2 style={{ fontSize: "1.2rem", margin: 0, fontWeight: 700 }}>{cat.category}</h2>
                    <span style={{ fontSize: "0.75rem", color: "var(--muted)", fontFamily: "var(--mono)" }}>
                      ({cat.items.length} formulas)
                    </span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "1rem" }}>
                    {cat.items.map((item) => (
                      <Card key={item.name} className="trigo-formula-card">
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: "8px" }}>
                            <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--muted)", letterSpacing: "0.06em" }}>
                              {item.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(item.formula)}
                              className="trigo-copy-btn"
                              title="Copy formula"
                            >
                              COPY
                            </button>
                          </div>
                          <div className="trigo-formula-box">{item.formula}</div>
                        </div>
                        <small style={{ color: "var(--muted)", fontSize: "0.76rem" }}>{item.note}</small>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Speed Challenge Quiz */}
        {activeTab === "quiz" && (
          <div style={{ maxWidth: "700px", margin: "0 auto" }}>
            <Card className="trigo-panel-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                <span className="eyebrow">QUESTION {quizIndex + 1} OF {QUIZ_QUESTIONS.length}</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.88rem", color: "var(--accent)", fontWeight: 700 }}>
                  SCORE: {quizScore} / {QUIZ_QUESTIONS.length}
                </span>
              </div>

              <h2 style={{ fontSize: "1.25rem", lineHeight: 1.4, margin: "0 0 1.5rem" }}>
                {QUIZ_QUESTIONS[quizIndex].question}
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
                {QUIZ_QUESTIONS[quizIndex].options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === QUIZ_QUESTIONS[quizIndex].answerIndex;
                  let cls = "";
                  if (showAnswer) {
                    if (isCorrect) cls = "is-correct";
                    else if (isSelected) cls = "is-wrong";
                  } else if (isSelected) {
                    cls = "is-selected";
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={showAnswer}
                      onClick={() => handleOptionSelect(idx)}
                      className={`home-quiz-option ${cls}`}
                    >
                      <span className="quiz-opt-letter">{String.fromCharCode(65 + idx)}</span>
                      <span className="quiz-opt-text">{opt}</span>
                      {showAnswer && isCorrect && <span className="quiz-opt-status">✓ Correct</span>}
                      {showAnswer && isSelected && !isCorrect && <span className="quiz-opt-status">✕ Incorrect</span>}
                    </button>
                  );
                })}
              </div>

              {showAnswer && (
                <div className="home-quiz-feedback is-correct" style={{ marginBottom: "1.25rem" }}>
                  <strong>EXPLANATION</strong>
                  <p style={{ marginTop: "6px" }}>{QUIZ_QUESTIONS[quizIndex].explanation}</p>
                </div>
              )}

              {showAnswer && (
                <button
                  type="button"
                  className="hero-cta"
                  onClick={nextQuiz}
                  style={{ width: "100%", justifyContent: "center", cursor: "pointer" }}
                >
                  {quizIndex < QUIZ_QUESTIONS.length - 1 ? "Next Question →" : "Restart Speed Quiz ↻"}
                </button>
              )}
            </Card>
          </div>
        )}

        {/* TAB 5: Integrated Trigo.DPSGV Live Portal */}
        {activeTab === "dpsgv" && (
          <div className="trigo-dpsgv-shell">
            <div className="trigo-dpsgv-toolbar">
              <div className="trigo-dpsgv-routes">
                {TRIGO_DPSGV_PAGES.map((page) => (
                  <button
                    key={page.id}
                    type="button"
                    className={`trigo-preset-btn ${dpsgvUrl === page.url ? "is-active" : ""}`}
                    onClick={() => { soundEngine.playClick(); setDpsgvUrl(page.url); }}
                  >
                    {page.label}
                  </button>
                ))}
              </div>
              <a
                href={dpsgvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="trigo-inline-link"
              >
                Open Fullscreen Tab ↗
              </a>
            </div>
            <div className="trigo-dpsgv-frame-wrap">
              <iframe
                key={dpsgvUrl}
                src={dpsgvUrl}
                title="Trigo.DPSGV Interactive Trigonometry Portal"
                className="trigo-dpsgv-iframe"
                allow="fullscreen"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
