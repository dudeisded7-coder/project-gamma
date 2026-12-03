import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion } from "framer-motion";
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider, useLocation, useNavigate, useParams } from "react-router-dom";
import { CustomCursor } from "./components/cursor/CustomCursor";
import { EntrySequence } from "./components/EntrySequence.jsx";
import { FocusStudio } from "./components/FocusStudio.jsx";
import { openBooks, primaryOpenBooks } from "./books.js";
import { courses, publicTextbooks, textbookCaution } from "./curriculum.js";
import { firebaseConfigured, loadFirebase, missingFirebaseConfig } from "./firebase.js";
import { Badge, Button, Card, EmptyState, ProgressBar, Skeleton, Tabs, ThemeToggle, Toast } from "./components/ui.jsx";
import { NotesLibrary } from "./pages/NotesLibrary.jsx";
import { PYQExplorer } from "./pages/PYQExplorer.jsx";
import { CoachingMaterial } from "./pages/CoachingMaterial.jsx";
import { TestSeries } from "./pages/TestSeries.jsx";
import { TrigoStudio } from "./pages/TrigoStudio.jsx";
import { CBTDrill } from "./pages/CBTDrill.jsx";
import { ChemNexus } from "./pages/ChemNexus.jsx";
import { CommandPalette } from "./components/CommandPalette.jsx";
import { QuickReaderModal } from "./components/QuickReaderModal.jsx";
import { HomeChapterLauncher } from "./components/HomeChapterLauncher.jsx";
import { HoloTiltCard } from "./components/HoloTiltCard.jsx";
import { FlashcardDeck3D } from "./components/WorkspaceLabs.jsx";
import { getBookIndex, getBookDownloadUrl, isSameOriginDownload } from "./data/bookIndexes.js";
import { soundEngine } from "./utils/audio.js";
import "./styles.css";
import "./immersive.css";
import "./components/entry-sequence.css";
import "./components/studio-hud.css";

const tracks = [
  { id: "PCM", name: "Physics · Chemistry · Maths", short: "PCM", mark: "∑" },
  { id: "PCB", name: "Physics · Chemistry · Biology", short: "PCB", mark: "✳" },
  { id: "Commerce", name: "Commerce", short: "COM", mark: "↗" },
  { id: "Humanities", name: "Humanities", short: "HUM", mark: "¶" },
];
const BookScene = React.lazy(() => import("./BookScene.jsx"));
const guestStorageKey = "study-shelf-profile-v2";
const StudyContext = createContext(null);

function useStudy() {
  const context = useContext(StudyContext);
  if (!context) throw new Error("Study Shelf pages must be rendered inside the app.");
  return context;
}

function belongsToTrack(book, track) {
  if (track === "all") return true;
  const subjects = (book.subjects || [book.subject]).map((subject) => subject.trim().toLowerCase());
  return book.track === track
    || ((track === "PCM" || track === "PCB") && subjects.some((subject) => ["physics", "chemistry"].includes(subject)))
    || ((track === "Commerce" || track === "Humanities") && subjects.includes("economics"));
}

function getBookSubjects(book) {
  return book.subjects || [book.subject];
}

function readGuestProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem(guestStorageKey) || "{}");
    const previousSavedIds = JSON.parse(localStorage.getItem("study-shelf-saved-books") || "[]");
    return {
      savedBookIds: [...new Set([
        ...(Array.isArray(profile.savedBookIds) ? profile.savedBookIds : []),
        ...(Array.isArray(previousSavedIds) ? previousSavedIds : []),
      ].filter((id) => typeof id === "string"))],
      completedUnitIds: Array.isArray(profile.completedUnitIds) ? profile.completedUnitIds.filter((id) => typeof id === "string") : [],
    };
  } catch (error) {
    console.error("Could not read the local study profile.", error);
    return { savedBookIds: [], completedUnitIds: [] };
  }
}

function writeGuestProfile(profile) {
  try {
    localStorage.setItem(guestStorageKey, JSON.stringify({
      savedBookIds: profile.savedBookIds,
      completedUnitIds: profile.completedUnitIds,
    }));
  } catch (error) {
    throw new Error(`Could not save your local study progress: ${error.message}`);
  }
}

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Study Shelf home">
      <span className="brand-icon" aria-hidden="true">s.</span>
      <span>study shelf</span>
    </Link>
  );
}

function MotionEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      document.querySelectorAll("[data-reveal]").forEach((item) => item.classList.add("is-visible"));
      return undefined;
    }

    document.documentElement.classList.add("has-scroll-reveals");
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-reveal]").forEach((element) => element.classList.add("is-visible"));
      return () => document.documentElement.classList.remove("has-scroll-reveals");
    }
    const observed = new WeakSet();
    const revealVisibleInViewport = () => {
      const vh = window.innerHeight || 900;
      document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.top <= vh + 160) {
          element.classList.add("is-visible");
        }
      });
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 900) + 160) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: "160px 0px" });
    const observeReveals = () => {
      document.querySelectorAll("[data-reveal]").forEach((element) => {
        if (!observed.has(element)) {
          observed.add(element);
          observer.observe(element);
        }
      });
      revealVisibleInViewport();
    };
    observeReveals();
    const safetyTimer = window.setTimeout(revealVisibleInViewport, 520);
    window.addEventListener("scroll", revealVisibleInViewport, { passive: true });
    window.addEventListener("resize", revealVisibleInViewport, { passive: true });
    const mutationObserver = new MutationObserver(observeReveals);
    const rootEl = document.getElementById("root");
    if (rootEl) mutationObserver.observe(rootEl, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(safetyTimer);
      window.removeEventListener("scroll", revealVisibleInViewport);
      window.removeEventListener("resize", revealVisibleInViewport);
      mutationObserver.disconnect();
      observer.disconnect();
      document.documentElement.classList.remove("has-scroll-reveals");
    };
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const bar = document.querySelector(".scroll-progress");
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (bar) bar.style.transform = `scaleX(${scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0})`;
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return <div className="scroll-progress" aria-hidden="true" />;
}

function Header({ user, route, savedCount, onSignOut, syncError, onOpenCommandPalette, onToggleAudio, isAudioMuted }) {
  const displayName = user?.displayName || user?.email?.split("@")[0];
  const isCurrent = (path) => route === path || (path !== "/" && route.startsWith(`${path}/`));
  const isArchiveSection = ["/notes", "/coaching"].some((p) => route === p);
  const isPracticeSection = ["/pyq", "/tests", "/drill"].some((p) => route === p);

  return (
    <>
      <header className="topbar">
        <Brand />
        <nav className="topnav" aria-label="Main navigation">
          <Link to="/" aria-current={route === "/" ? "page" : undefined} onClick={() => soundEngine.playClick()}>Home</Link>
          <Link to="/library" aria-current={isCurrent("/library") ? "page" : undefined} onClick={() => soundEngine.playClick()}>Library</Link>
          <Link to="/notes" aria-current={isArchiveSection ? "page" : undefined} onClick={() => soundEngine.playClick()}>Notes &amp; Modules</Link>
          <Link to="/pyq" aria-current={isPracticeSection ? "page" : undefined} onClick={() => soundEngine.playClick()}>PYQs &amp; Tests</Link>
          <Link to="/chem" aria-current={isCurrent("/chem") ? "page" : undefined} onClick={() => soundEngine.playClick()}>Chem Matrix</Link>
          {user && !user.isAnonymous && (
            <Link to="/dashboard" aria-current={isCurrent("/dashboard") ? "page" : undefined} onClick={() => soundEngine.playClick()}>Workspace</Link>
          )}
        </nav>
        <div className="header-actions-bar">
          <button
            type="button"
            className="header-cmd-btn"
            onClick={onOpenCommandPalette}
            title="Search books, notes, formulas (Ctrl + K)"
            aria-label="Open command search"
          >
            <span aria-hidden="true">⌕</span>
            <span className="cmd-label">Search</span>
            <kbd className="cmd-kbd">⌘K</kbd>
          </button>
          <button
            type="button"
            className="header-audio-btn"
            onClick={onToggleAudio}
            title={isAudioMuted ? "Unmute audio" : "Mute audio"}
            aria-label={isAudioMuted ? "Unmute audio" : "Mute audio"}
          >
            {isAudioMuted ? "♪ Off" : "♪ Sound"}
          </button>
          <div className="header-account">
            <Link className="saved-link" to={user && !user.isAnonymous ? "/dashboard/library" : "/login"}>
              <span className="saved-star" aria-hidden="true">✳</span>
              <span className="saved-label">Saved</span> <span className="saved-count">{savedCount}</span>
            </Link>
            {user && !user.isAnonymous ? (
              <div className="user-menu">
                <Link className="user-name" to="/dashboard/settings" title={user.email || ""}>{displayName || "Account"}</Link>
                <button onClick={onSignOut} className="sign-in-button">Sign out</button>
              </div>
            ) : (
              <Link to="/login" className="sign-in-button">{user?.isAnonymous ? "Secure shelf" : "Sign in"}</Link>
            )}
          </div>
        </div>
      </header>
      {syncError && <Toast variant="error">{syncError}</Toast>}
    </>
  );
}

function Footer({ user, onReplayIntro }) {
  return (
    <footer className="footer">
      <Brand />
      <p>
        <strong>Study Shelf</strong> by <strong>Tanush Saha</strong> · Visual Trigonometry &amp;{" "}
        <a href="https://trigo-aarush.netlify.app/trigo.dpsgv/" target="_blank" rel="noopener noreferrer">
          trigo.dpsgv
        </a>{" "}
        by <strong>Aarush Samal</strong>.
      </p>
      <nav className="footer-navigation" aria-label="More pages">
        <Link to="/">Home</Link>
        <Link to="/library">Library</Link>
        <Link to="/notes">Notes &amp; Formulas</Link>
        <Link to="/coaching">Coaching Modules</Link>
        <Link to="/pyq">Past Papers (PYQs)</Link>
        <Link to="/tests">Mock Test Series</Link>
        <Link to="/drill">CBT Exam Drill</Link>
        <Link to="/chem">Chem Matrix</Link>
        <Link to="/dashboard/trigo">Trigo Lab (Aarush Samal · Sign in)</Link>
        <Link to="/about">About &amp; Credits</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        {(!user || user.isAnonymous) && <><Link to="/login">Sign in</Link><Link to="/signup">Create account</Link></>}
        {user && !user.isAnonymous && <><Link to="/dashboard">Workspace</Link><Link to="/dashboard/progress">Study map</Link>
          <Link to="/dashboard/library">Saved books</Link></>}
      </nav>
      <div className="footer-bottom-row">
        <span className="footer-small">© 2026 STUDY SHELF BY TANUSH SAHA · TRIGO LAB &amp; TRIGO.DPSGV BY AARUSH SAMAL</span>
        {onReplayIntro && (
          <button
            type="button"
            onClick={onReplayIntro}
            className="footer-replay-btn"
          >
            Replay Intro Sequence ↻
          </button>
        )}
      </div>
    </footer>
  );
}

class VisualErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("The 3D book scene could not be rendered; using the static illustration.", error);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function HomePage({ onChooseTrack, savedCount, savedIds, onToggleSaved, onSearchSources, completedCount, user, onQuickRead, onInspectVolume }) {
  const [sourceSearch, setSourceSearch] = useState("");
  const instantDownloadBooks = openBooks.filter((book) => book.publisher === "OpenStax" && book.downloadUrl);
  const completionPercent = completedCount > 0
    ? Math.max(1, Math.round((completedCount / courses.reduce((sum, course) => sum + course.units.length, 0)) * 100))
    : 0;
  function moveHeroArtwork(event) {
    if (window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--pointer-x", `${(x * 12).toFixed(1)}px`);
    event.currentTarget.style.setProperty("--pointer-y", `${(y * 9).toFixed(1)}px`);
  }
  function resetHeroArtwork(event) {
    event.currentTarget.style.setProperty("--pointer-x", "0px");
    event.currentTarget.style.setProperty("--pointer-y", "0px");
  }
  return (
    <>
      <section className="hero" data-reveal>
        <div className="hero-copy">
          <p className="eyebrow">STUDY SHELF BY TANUSH SAHA</p>
          <h1>Read deeper.<br /><em>Find your way.</em></h1>
          <p className="hero-description">
            An editorial study shelf and spatial library across PCM, PCB, Commerce and Humanities.
            Open exact NCERT chapters, classic textbooks, and exam archives—then sign in for your private workspace.
          </p>
          <Link className="hero-cta" to={user && !user.isAnonymous ? "/dashboard" : "/signup"}>
            {user && !user.isAnonymous ? "Open your workspace" : "Enter your study universe"} <span aria-hidden="true">↗</span></Link>
          <Link className="hero-secondary-link" to="/library">Explore the open library <span aria-hidden="true">↗</span></Link>
          <div className="hero-footnote"><span className="footnote-line" /><span>Curated books. Direct chapter PDFs. Signed-in labs &amp; flashcards.</span></div>
        </div>
        <div className="hero-art" aria-label="Interactive 3D constellation of study books" role="region"
          onPointerMove={moveHeroArtwork} onPointerLeave={resetHeroArtwork}>
          <div className="hero-scene">
            <VisualErrorBoundary><React.Suspense fallback={null}><BookScene onInspectVolume={onInspectVolume} /></React.Suspense></VisualErrorBoundary>
          </div>
          <div className="hero-scene-fallback" aria-hidden="true">
            <div className="fallback-orbit fallback-orbit-one" />
            <div className="fallback-orbit fallback-orbit-two" />
            <div className="fallback-book fallback-book-back" />
            <div className="fallback-book fallback-book-front" />
          </div>
          <span className="art-caption">CLICK A VOLUME TO INSPECT</span>
        </div>
        <div className="hero-index"><span>BY TANUSH SAHA</span> / BUILT FOR STUDY</div>
        <a className="hero-scroll-cue" href="#pathways"><span /> SCROLL TO EXPLORE</a>
      </section>
      <div className="ticker" aria-label="Highlights"><div className="ticker-track">
        {Array.from({ length: 4 }, (_, index) => <span key={index}>STUDY SHELF BY TANUSH SAHA <b>✳</b> CHAPTER-INDEXED PDFS <b>✳</b></span>)}
      </div></div>
      <section className="section-wrap home-pathways" id="pathways" data-reveal>
        <div className="section-heading">
          <div><p className="eyebrow">01 — FOUR STUDY STREAMS</p><h2>What are you<br /><em>here to explore?</em></h2></div>
          <p className="section-aside">Four study paths · 24 subjects<br />Choose a stream to open your syllabus and sources.</p>
        </div>
        <div className="pathway-grid">
          {tracks.map((track, index) => (
            <button className={`pathway-card pathway-${index + 1}`} key={track.id} onClick={() => onChooseTrack(track.id)}>
              <span className="pathway-mark" aria-hidden="true">{track.mark}</span><span className="pathway-number">0{index + 1}</span>
              <span className="pathway-name">{track.name}</span><span className="pathway-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </section>
      <HomeChapterLauncher onQuickRead={onQuickRead} showArchiveHub={false} />
      <section className="home-source-preview page-wrap" data-reveal>
        <div className="dashboard-section-heading"><div><p className="eyebrow">02 — CURATED LIBRARY &amp; ARCHIVE SOURCES</p>
          <h2>Find the source.<br /><em>Open the chapter.</em></h2></div>
          <form className="home-source-search" role="search" onSubmit={(event) => {
            event.preventDefault();
            onSearchSources(sourceSearch);
          }}>
            <label className="sr-only" htmlFor="home-source-search">Search open learning resources</label>
            <input id="home-source-search" type="search" value={sourceSearch} onChange={(event) => setSourceSearch(event.target.value)}
              placeholder="Search book, author, or exam" />
            <button type="submit" aria-label="Search the open library">Search ↗</button>
          </form>
        </div>
        <div className="book-grid">{primaryOpenBooks.map((book, index) => <BookCard key={book.id} book={book}
          saved={savedIds.includes(book.id)} onToggle={onToggleSaved} onQuickRead={onQuickRead} style={{ "--card-index": index }} />)}</div>
        <div className="home-library-links-row">
          <Link className="hero-secondary-link" to="/library">Explore full book &amp; chapter catalog <span aria-hidden="true">↗</span></Link>
          <a className="hero-secondary-link" href="#instant-downloads">Free one-click PDF books <span aria-hidden="true">↓</span></a>
          <Link className="hero-secondary-link" to="/drill">Practice NTA CBT &amp; Quick Sprint <span aria-hidden="true">↗</span></Link>
          <Link className="hero-secondary-link" to="/notes">Browse Notes &amp; Coaching Archives <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
      <section className="instant-download-books page-wrap" id="instant-downloads" data-reveal>
        <div className="instant-downloads-heading">
          <div><p className="eyebrow">OPEN ACCESS · PUBLISHER PDFs</p><h2>Books ready to <em>download.</em></h2></div>
          <p>Free OpenStax textbooks, linked directly to the publisher’s PDF. File sizes are shown before you open one.</p>
        </div>
        <div className="instant-download-grid">
          {instantDownloadBooks.map((book) => (
            <article className="instant-download-card" key={book.id}>
              <div className="instant-download-meta">
                <span>{getBookSubjects(book)[0]}</span>
                <span>{book.downloadSize}</span>
              </div>
              <h3><Link to={`/book/${book.id}`}>{book.title}</Link></h3>
              <p>By {book.author}</p>
              <div className="instant-download-actions">
                <a
                  href={getBookDownloadUrl(book)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="instant-download-button"
                  onClick={() => soundEngine.playClick()}
                >
                  Download PDF ↓
                </a>
                <Link to={`/book/${book.id}`} onClick={() => soundEngine.playClick()}>Read in app ↗</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="workspace-preview page-wrap" id="how-it-works" data-reveal>
        <div className="workspace-preview-copy">
          <p className="eyebrow">03 — SIGNED-IN WORKSPACE</p>
          <h2>Your private bench,<br /><em>with labs unlocked.</em></h2>
          <p>
            Sign in for your personal reading shelf with private book notes, Focus Timer soundscapes, 3D Active Recall Flashcards, and{" "}
            <strong>Trigo Lab &amp; trigo.dpsgv</strong> (by <strong>Aarush Samal</strong>).
          </p>
          <div className="workspace-preview-cta-group">
            <Link className="hero-cta" to={user && !user.isAnonymous ? "/dashboard" : "/signup"}>
              {user && !user.isAnonymous ? "Open your workspace" : "Create your free workspace"} <span aria-hidden="true">↗</span>
            </Link>
            <Link className="hero-secondary-link" to="/dashboard/trigo">
              Trigo Lab by Aarush Samal <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
        <div className="workspace-preview-scene" aria-hidden="true">
          <div className="preview-orbit preview-orbit-one" />
          <div className="preview-orbit preview-orbit-two" />
          <div className="preview-book preview-book-one"><span>TRIGO LAB<br />AARUSH SAMAL</span><i>01</i></div>
          <div className="preview-book preview-book-two"><span>3D CARDS<br />&amp; NOTES</span><i>02</i></div>
          <div className="preview-book preview-book-three"><span>FOCUS<br />STUDIO</span><i>03</i></div>
          <div className="preview-progress"><span>STUDY MAP</span><strong>{completedCount.toString().padStart(2, "0")}</strong><small>TOPICS TRACKED</small><i style={{ "--progress": `${completionPercent}%` }} /></div>
          <span className="preview-caption">{savedCount} BOOKS ON YOUR SHELF</span>
        </div>
      </section>
      <section className="manifesto"><div className="manifesto-shape" aria-hidden="true">S</div>
        <p className="eyebrow">A NOTE FROM THE SHELF</p><h2>Learning isn’t a<br />race to the <em>last page.</em></h2>
        <p className="manifesto-copy">Study Shelf (by Tanush Saha) pairs trusted open reading, chapter-indexed textbooks, and integrated tools like Aarush Samal&apos;s trigo.dpsgv in one calm workspace.</p>
        <Link to="/about" className="manifesto-link">Read credits &amp; story <span>↗</span></Link>
      </section>
    </>
  );
}

function DashboardPage({ user, savedCount, completedIds, completedCount, firebaseReady, syncError }) {
  const totalUnits = courses.reduce((sum, course) => sum + course.units.length, 0);
  const nextCourse = courses.find((course) => course.units.some((unit) => !completedIds.includes(unit.id)));
  const nextUnit = nextCourse?.units.find((unit) => !completedIds.includes(unit.id));
  const firstBooks = [...publicTextbooks, ...openBooks].slice(0, 3);

  return (
    <section className="page-wrap dashboard-page">
      <div className="dashboard-eyebrow-row">
        <p className="eyebrow">YOUR STUDY SHELF WORKSPACE · CURATED BY TANUSH SAHA</p>
        <span className="workspace-sync-pill">
          {firebaseConfigured ? (firebaseReady && !syncError ? "Cloud sync active" : "Syncing profile…") : "Local browser storage"}
        </span>
      </div>
      <div className="dashboard-welcome">
        <div><p className="dashboard-kicker">A NEW PAGE, {new Date().toLocaleDateString(undefined, { weekday: "long" }).toUpperCase()}</p>
          <h1>{user?.displayName ? `Welcome back, ${user.displayName.split(" ")[0]}.` : "Welcome to your shelf."}<br />
            <em>Where to next?</em></h1>
          <p>Your private bench for saved books, study notes, 3D flashcards, Focus Studio, and Trigo Lab.</p>
        </div>
        <Link className="hero-cta" to={nextCourse ? "/dashboard/progress" : "/library"}>{nextCourse ? "Open study map & 3D cards" : "Explore library"} <span aria-hidden="true">↗</span></Link>
      </div>
      <div className="dashboard-metrics">
        <article className="dashboard-metric"><span>YOUR READING LIST</span><strong>{savedCount.toString().padStart(2, "0")}</strong><Link to="/dashboard/library">Saved titles &amp; notes ↗</Link></article>
        <article className="dashboard-metric"><span>TOPICS EXPLORED</span><strong>{completedCount.toString().padStart(2, "0")}</strong><Link to="/dashboard/progress">{totalUnits} across 24 courses ↗</Link></article>
        <article className="dashboard-metric"><span>WORKSPACE LAB</span><strong>TRIGO</strong><Link to="/dashboard/trigo">Trigo Lab · Aarush Samal ↗</Link></article>
      </div>
      {nextUnit && <section className="dashboard-next-card">
        <div className="next-card-mark" aria-hidden="true">✳</div>
        <div><p className="eyebrow">NEXT RECOMMENDED TOPIC · CLASS {nextCourse.grade} {nextCourse.subject.toUpperCase()}</p>
          <h2>{nextUnit.title}</h2><p>{nextUnit.chapter} · Pick up at your own pace.</p></div>
        <Link to="/dashboard/progress">Open your study map <span aria-hidden="true">↗</span></Link>
      </section>}
      <div className="dashboard-section-heading"><div><p className="eyebrow">SIGNED-IN TOOLS</p><h2>Make this space <em>yours.</em></h2></div>
        <span>Everything unlocked for your account.</span></div>
      <div className="dashboard-action-grid">
        <Link to="/dashboard/library" className="dashboard-action action-library"><span>01 / PRIVATE NOTES</span><i>▤</i><strong>Saved library &amp; notes</strong><small>Keep personal study notes directly beside each saved book.</small></Link>
        <Link to="/dashboard/progress" className="dashboard-action action-topics"><span>02 / ACTIVE RECALL</span><i>✓</i><strong>Study map, 3D cards &amp; focus</strong><small>Track NCERT topics, flip 3D flashcards, and run timed focus sessions.</small></Link>
        <Link to="/dashboard/trigo" className="dashboard-action action-shelf"><span>03 / BY AARUSH SAMAL</span><i>△</i><strong>Trigo Lab &amp; trigo.dpsgv</strong><small>Unit circle, SOHCAHTOA triangle solver, wave lab, and integrated portal.</small></Link>
      </div>
      <section className="dashboard-reading">
        <div className="dashboard-section-heading"><div><p className="eyebrow">QUICK READING LAUNCH</p><h2>Open a good <em>book.</em></h2></div>
          <Link to="/library">Browse full library ↗</Link></div>
        <div className="dashboard-book-list">{firstBooks.map((book, index) => <Link className="dashboard-book-row" to={`/book/${book.id}`} key={book.id}>
          <span>0{index + 1}</span><div><strong>{book.title}</strong><small>{book.author} · {book.subject}</small></div><b>↗</b>
        </Link>)}</div>
      </section>
    </section>
  );
}

function TopicPage({ trackFilter, onTrackChange, completedIds, onToggle, firebaseUser, onSignIn }) {
  const [grade, setGrade] = useState("XI");
  const [courseFilter, setCourseFilter] = useState("all");
  const [search, setSearch] = useState("");
  const scopedCourses = courses.filter((course) => {
    const belongsToTrack = trackFilter === "all" || course.streams.includes(trackFilter);
    const matchesGrade = grade === "both" || course.grade === grade;
    const matchesSubject = courseFilter === "all" || course.id === courseFilter;
    return belongsToTrack && matchesGrade && matchesSubject;
  });
  const matchingUnits = scopedCourses.flatMap((course) =>
    course.units
      .filter((unit) => `${course.subject} ${unit.chapter} ${unit.title}`.toLowerCase().includes(search.trim().toLowerCase()))
      .map((unit) => ({ ...unit, course })),
  );
  const completed = matchingUnits.filter(({ id }) => completedIds.includes(id)).length;
  const percent = matchingUnits.length ? Math.round((completed / matchingUnits.length) * 100) : 0;

  return (
    <section className="page-wrap study-map-page">
      <p className="eyebrow">THE STUDY MAP · YOUR CHECKLIST, YOUR PACE</p>
      <div className="page-heading-row"><h1>Every subject.<br /><em>One step at a time.</em></h1>
        <p>Pick your stream and class, open a chapter, and check off the learning points you have studied.</p></div>
      <div className="coverage-panel">
        <div className="coverage-copy"><span>YOUR COVERAGE</span><strong>{percent}%</strong>
          <p>{completed} of {matchingUnits.length} topics complete</p></div>
        <ProgressBar className="coverage-track" label="Topic coverage" value={percent} />
        {!firebaseUser && firebaseConfigured && <button className="coverage-account" onClick={onSignIn}>Sign in to sync your progress across devices ↗</button>}
        {!firebaseConfigured && <p className="coverage-account-hint">Progress is saved on this browser. Add free Firebase settings to enable login and syncing.</p>}
      </div>
      <div className="topic-filters">
        <label><span>STUDY PATH</span><select value={trackFilter} onChange={(event) => {
          onTrackChange(event.target.value);
          setCourseFilter("all");
        }}>
          <option value="all">Every stream</option>{tracks.map((track) => <option value={track.id} key={track.id}>{track.name}</option>)}
        </select></label>
        <label><span>CLASS</span><select value={grade} onChange={(event) => {
          setGrade(event.target.value);
          setCourseFilter("all");
        }}>
          <option value="XI">Class XI</option><option value="XII">Class XII</option><option value="both">Classes XI &amp; XII</option>
        </select></label>
        <label className="course-filter"><span>SUBJECT</span><select value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}>
          <option value="all">All subjects</option>
          {[...new Map(scopedCourses.map((course) => [course.subject, course.subject])).values()].map((subject) => (
            <optgroup key={subject} label={subject}>{scopedCourses.filter((course) => course.subject === subject).map((course) => (
              <option value={course.id} key={course.id}>Class {course.grade} · {course.subject}</option>))}
            </optgroup>
          ))}
        </select></label>
        <label className="topic-search"><span>FIND A TOPIC</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="e.g. electrostatics" /></label>
      </div>
      <div className="course-list">
        {scopedCourses.map((course) => {
          const units = course.units.filter((unit) => `${course.subject} ${unit.chapter} ${unit.title}`.toLowerCase().includes(search.trim().toLowerCase()));
          if (!units.length) return null;
          const done = units.filter((unit) => completedIds.includes(unit.id)).length;
          const coursePercent = Math.round((done / units.length) * 100);
          const book = publicTextbooks.find((title) => title.subject === course.subject && title.grade === course.grade);
          return (
            <details className="course-accordion" key={course.id}>
              <summary className="course-summary">
                <span className="course-grade">CLASS {course.grade}</span>
                <span className="course-title">{course.subject}</span>
                <span className="course-book">{course.bookTitle}</span>
                <span className="course-progress">{done}/{units.length} topics</span>
                <span className="course-chevron" aria-hidden="true">↗</span>
              </summary>
              <div className="course-body">
                <div className="course-progress-track"><span style={{ width: `${coursePercent}%` }} /></div>
                {units.map((unit) => (
                  <label className={`study-unit ${completedIds.includes(unit.id) ? "unit-complete" : ""}`} key={unit.id}>
                    <input type="checkbox" checked={completedIds.includes(unit.id)} onChange={() => onToggle(unit.id)} />
                    <span className="unit-checkbox" aria-hidden="true">{completedIds.includes(unit.id) ? "✓" : ""}</span>
                    <span><small>{unit.chapter}</small><strong>{unit.title}</strong></span>
                  </label>
                ))}
                <Link className="unit-book-link" to="/library">
                  Open the official NCERT Class {course.grade} {course.subject} textbook ↗
                </Link>
                {!book && <span className="unit-note">Find the relevant chapter by its heading in the NCERT book.</span>}
              </div>
            </details>
          );
        })}
      </div>
      {!matchingUnits.length && <div className="empty-state"><span>✳</span><h3>No matching topics.</h3><p>Try a different search, subject, stream, or class.</p></div>}
      <p className="curriculum-caution">{textbookCaution} <a href="https://cbseacademic.nic.in/curriculum_2027.html" target="_blank" rel="noreferrer">Official CBSE 2026–27 curriculum ↗</a></p>
    </section>
  );
}

function BookCard({ book, saved, onToggle, style, onQuickRead, privateLibrary, noteValue, onSaveNote }) {
  const link = book.publicPath ? `${import.meta.env.BASE_URL}${book.publicPath}` : book.href;
  const chapters = useMemo(() => getBookIndex(book), [book]);
  const downloadUrl = useMemo(() => getBookDownloadUrl(book, chapters[0] || null), [book, chapters]);
  const sameOrigin = isSameOriginDownload(downloadUrl);
  const isRar = Boolean(downloadUrl && /\.rar(\b|&|$)/i.test(downloadUrl));
  const [noteOpen, setNoteOpen] = useState(false);
  const [draftNote, setDraftNote] = useState(noteValue || "");

  useEffect(() => {
    setDraftNote(noteValue || "");
  }, [noteValue]);

  return (
    <article className="book-card" style={style}>
      <HoloTiltCard maxTilt={5} glare className="book-cover-tilt-wrap">
        <Link className={`book-cover cover-${book.color}`} to={`/book/${book.id}`}
          aria-label={`View details for ${book.title}`}>
          <span className="cover-topline">{book.type === "official" ? `${book.publisher} · OFFICIAL` : book.publisher} <span>·</span> {book.number}</span>
          <span className="cover-orb" /><span className="cover-title">{book.cover}</span>
          <span className="cover-bottomline">{chapters.length > 1 ? `${chapters.length} CHAPTERS INDEXED` : book.publicPath ? "AVAILABLE ON THIS SITE" : "OPEN AT SOURCE"}</span>
          <span className="cover-open" aria-hidden="true">↗</span>
        </Link>
      </HoloTiltCard>
      <div className="book-details">
        <div className="book-meta"><span>{getBookSubjects(book).join(" · ")}</span><span>{book.level}</span></div>
        <h3><Link to={`/book/${book.id}`}>{book.title}</Link></h3><p className="book-author">By {book.author}</p>
        <p className="book-description">{book.description}</p>
        {privateLibrary && saved && onSaveNote && (
          <div className="saved-book-note-wrap">
            <button
              type="button"
              className="saved-note-toggle"
              onClick={() => { soundEngine.playClick(); setNoteOpen((o) => !o); }}
            >
              {noteValue ? "Edit study note" : "+ Add private study note"}
            </button>
            {noteOpen && (
              <div className="saved-note-editor">
                <textarea
                  rows={2}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Jot key page numbers, formulas, or revision reminders..."
                />
                <div className="saved-note-actions">
                  <button
                    type="button"
                    className="quick-preview-btn is-primary"
                    onClick={() => {
                      soundEngine.playClick();
                      onSaveNote(book.id, draftNote);
                      setNoteOpen(false);
                    }}
                  >
                    Save note
                  </button>
                </div>
              </div>
            )}
            {!noteOpen && noteValue && <p className="saved-note-preview">{noteValue}</p>}
          </div>
        )}
        <div className="book-actions">
          {onQuickRead ? (
            <button
              type="button"
              className="quick-preview-btn is-primary"
              onClick={() => onQuickRead(book)}
              aria-label={`Open index and read ${book.title} in app`}
            >
              Read / Index ({chapters.length})
            </button>
          ) : null}
          {downloadUrl && (
            <a
              className="book-dl-btn"
              href={downloadUrl}
              download={sameOrigin ? "" : undefined}
              target={sameOrigin ? undefined : "_blank"}
              rel={sameOrigin ? undefined : "noopener noreferrer"}
              onClick={() => soundEngine.playClick()}
              title={`Download ${book.title}`}
            >
              {isRar ? "RAR ↓" : "Download ↓"}
            </a>
          )}
          <a className="source-link" href={book.directDriveUrl || link} target="_blank" rel="noopener noreferrer">
            {book.directDriveUrl ? "Drive" : book.publicPath ? "PDF" : book.source}<span aria-hidden="true"> ↗</span>
          </a>
          <button className={`bookmark-button ${saved ? "is-saved" : ""}`} onClick={() => onToggle(book)}
            aria-label={`${saved ? "Remove" : "Save"} ${book.title}`} aria-pressed={saved}>{saved ? "✳" : "＋"}</button>
        </div>
      </div>
    </article>
  );
}

function BookPage({ savedIds, onToggleSaved, initialSavedOnly = false, privateLibrary = false, onQuickRead, savedBookNotes = {}, onSaveBookNote }) {
  const location = useLocation();
  const [track, setTrack] = useState(initialSavedOnly ? "all" : "all");
  const [grade, setGrade] = useState("all");
  const [subject, setSubject] = useState("all");
  const [sourceType, setSourceType] = useState("all");
  const [examFocus, setExamFocus] = useState("all");
  const [sort, setSort] = useState("recommended");
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get("q") || "");
  const [savedOnly, setSavedOnly] = useState(initialSavedOnly);
  const [visibleCount, setVisibleCount] = useState(12);
  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get("q") || "");
  }, [location.search]);
  useEffect(() => {
    setVisibleCount(12);
  }, [examFocus, grade, savedOnly, search, sort, sourceType, subject, track]);
  const visibleBooks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...publicTextbooks, ...openBooks]
      .filter((book) => belongsToTrack(book, track))
      .filter((book) => grade === "all" || book.level.includes(grade))
      .filter((book) => subject === "all" || getBookSubjects(book).includes(subject))
      .filter((book) => sourceType === "all"
        || (sourceType === "official" ? book.type === "official"
          : sourceType === "reference" ? book.type === "reference" : book.type !== "official" && book.type !== "reference"))
      .filter((book) => examFocus === "all" || !book.examFocus || book.examFocus.includes(examFocus))
      .filter((book) => !savedOnly || savedIds.includes(book.id))
      .filter((book) => !query || [book.title, book.author, book.level, book.examFocus?.join(" "), ...getBookSubjects(book), book.publisher, book.description]
        .join(" ").toLowerCase().includes(query))
      .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title)
        : sort === "subject" ? a.subject.localeCompare(b.subject) || a.title.localeCompare(b.title)
          : 0);
  }, [examFocus, grade, savedIds, savedOnly, search, sort, sourceType, subject, track]);
  const displayedBooks = visibleBooks.slice(0, visibleCount);

  return (
    <section className="page-wrap books-page">
      <p className="eyebrow">{privateLibrary ? "YOUR STUDY LIBRARY · SIGNED-IN WORKSPACE" : "THE OPEN SHELF · BOOKS WITH A GOOD SOURCE"}</p>
      <div className="page-heading-row"><h1>{savedOnly ? <>Your saved<br /><em>reading.</em></> : privateLibrary ? <>Your study<br /><em>library.</em></> : <>Find your next<br /><em>good book.</em></>}</h1>
        <p>{savedOnly ? "A small collection of good places to pick up where you left off." : "Browse official and openly available books and study resources. Save useful sources to keep them close; readings always open at their provider."}</p></div>
      <div className="book-filters">
        <Tabs className="track-tabs" itemClassName="track-tab" label="Filter books by study path"
          value={track} onChange={setTrack}
          items={[{ value: "all", label: "ALL" }, ...tracks.map((item) => ({ value: item.id, label: item.short }))]} />
        <label className="grade-filter"><span>CLASS</span><select value={grade} onChange={(event) => setGrade(event.target.value)}>
          <option value="all">XI &amp; XII</option><option value="XI">XI</option><option value="XII">XII</option></select></label>
        <label className="grade-filter"><span>SUBJECT</span><select value={subject} onChange={(event) => setSubject(event.target.value)}>
          <option value="all">All subjects</option>{[...new Set([...publicTextbooks, ...openBooks].flatMap(getBookSubjects))].sort().map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className="grade-filter"><span>SOURCE</span><select value={sourceType} onChange={(event) => setSourceType(event.target.value)}>
          <option value="all">All sources</option><option value="official">Official sources</option>
          <option value="open">Open resources</option><option value="reference">Book editions</option></select></label>
        <label className="grade-filter"><span>EXAM</span><select value={examFocus} onChange={(event) => setExamFocus(event.target.value)}>
          <option value="all">All exams</option><option value="JEE">JEE</option><option value="NEET">NEET</option></select></label>
        <label className="grade-filter"><span>SORT</span><select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="recommended">Recommended</option><option value="title">Title A–Z</option><option value="subject">Subject</option></select></label>
        <label className="book-search"><span className="sr-only">Search books</span><input value={search} onChange={(event) => setSearch(event.target.value)}
          type="search" placeholder="Search title, author, or subject" /></label>
        <button className={`saved-only-button ${savedOnly ? "filter-on" : ""}`} onClick={() => setSavedOnly((current) => !current)}>
          {savedOnly ? "Saved only ✳" : `Saved · ${savedIds.length}`}
        </button>
      </div>
      <div className="catalog-heading"><span>{savedOnly ? "YOUR SAVED BOOKS"
        : `${examFocus === "all" ? tracks.find((item) => item.id === track)?.name || "ALL STUDY PATHS" : `${examFocus} FOCUS`} · CURATED SOURCES`}</span>
        <span>{visibleBooks.length} {visibleBooks.length === 1 ? "resource" : "resources"}</span></div>
      <div className="book-grid">
        {displayedBooks.map((book, index) => <BookCard key={book.id} book={book} saved={savedIds.includes(book.id)}
          onToggle={onToggleSaved} onQuickRead={onQuickRead} privateLibrary={privateLibrary}
          noteValue={savedBookNotes[book.id] || ""} onSaveNote={onSaveBookNote}
          style={{ "--card-index": index }} />)}
      </div>
      {visibleBooks.length > displayedBooks.length && <button className="load-more-button" onClick={() => setVisibleCount((count) => count + 12)}>
        Show more sources · {visibleBooks.length - displayedBooks.length} remaining ↘
      </button>}
      {!visibleBooks.length && <>
        <EmptyState title={savedOnly ? "Your reading list is ready to grow." : "No resources match this search."}>
          {savedOnly ? "Save a title from the open library and it will be waiting here." : "Try another subject, title, exam, or class."}
        </EmptyState>
        <button className="load-more-button" type="button" onClick={() => {
          setTrack("all");
          setGrade("all");
          setSubject("all");
          setSourceType("all");
          setExamFocus("all");
          setSort("recommended");
          setSearch("");
          setSavedOnly(false);
        }}>Clear all filters</button>
      </>}
      <div className="rights-note"><span>READ IT FROM THE SOURCE</span><p>Study Shelf does not host third-party books. Open resources link to their providers; reference-book links search Google Books for legitimate editions and available previews. Availability and reuse terms vary. Check the current exam syllabus before relying on a resource.</p></div>
    </section>
  );
}

function AuthDialog({ services, currentUser, onClose, connectionError, onRetry, initialMode = "signin" }) {
  const [mode, setMode] = useState(currentUser?.isAnonymous ? "upgrade" : initialMode);
  const upgrading = currentUser?.isAnonymous;
  const dialogRef = useRef(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previousFocus = document.activeElement;
    dialog.querySelector("input:not(:disabled)")?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...dialog.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), a[href]',
      )];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!services) { setError("Firebase is still connecting. Try again in a moment."); return; }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signup" || mode === "upgrade") {
        const credential = mode === "upgrade"
            ? await services.linkWithCredential(
              currentUser,
              services.EmailAuthProvider.credential(email, password),
            )
            : await services.createUserWithEmailAndPassword(services.auth, email, password);
          if (displayName.trim()) await services.updateProfile(credential.user, { displayName: displayName.trim() });
        } else if (mode === "signin") {
          await services.signInWithEmailAndPassword(services.auth, email, password);
        } else {
        await services.sendPasswordResetEmail(services.auth, email);
        setNotice("If an account exists for this address, a password-reset link is on its way.");
      }
    } catch (authError) {
      const friendlyErrors = {
        "auth/invalid-email": "Enter a valid email address.",
        "auth/email-already-in-use": "That email already has an account. Sign in instead.",
        "auth/weak-password": "Choose a password with at least six characters.",
        "auth/invalid-credential": "The email or password is not correct.",
        "auth/user-disabled": "This account has been disabled.",
        "auth/too-many-requests": "Too many attempts. Wait a little, then try again.",
        "auth/operation-not-allowed": "Enable Email/Password sign-in in Firebase Authentication first.",
        "auth/popup-blocked": "Allow pop-ups for this site and try Google sign-in again.",
        "auth/invalid-api-key": "Firebase rejected this app's API key. Check the GitHub Actions web-app configuration and rerun the Pages deployment.",
        "auth/unauthorized-domain": `Add ${window.location.hostname} to Firebase Authentication → Settings → Authorized domains, then redeploy.`,
        "auth/network-request-failed": "Firebase could not be reached. Check your connection and try again.",
        "auth/popup-closed-by-user": "The Google sign-in window was closed before sign-in completed.",
        "auth/account-exists-with-different-credential": "This email already uses another sign-in method. Sign in with that method first.",
      };
      setError(friendlyErrors[authError.code] || `Could not complete sign-in: ${authError.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!services) { setError("Firebase is still connecting. Try again in a moment."); return; }
    setBusy(true);
    setError("");
    try {
      const provider = new services.GoogleAuthProvider();
      if (currentUser?.isAnonymous) await services.linkWithPopup(currentUser, provider);
      else await services.signInWithPopup(services.auth, provider);
    } catch (authError) {
      setError(authError.code === "auth/unauthorized-domain"
        ? `Add ${window.location.hostname} to Firebase Authentication → Settings → Authorized domains, then try again.`
        : authError.code === "auth/popup-blocked"
          ? "Allow pop-ups for this site and try Google sign-in again."
          : authError.code === "auth/invalid-api-key"
            ? "Firebase rejected this app's API key. Check the GitHub Actions web-app configuration and rerun the Pages deployment."
            : authError.code === "auth/network-request-failed"
              ? "Firebase could not be reached. Check your connection and try again."
          : `Google sign-in failed: ${authError.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="auth-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="auth-heading">
        <button className="auth-close" onClick={onClose} aria-label="Close sign-in">×</button>
        <p className="eyebrow">YOUR SHELF · FREE ACCOUNTS</p>
        <h2 id="auth-heading">{mode === "signup" || mode === "upgrade"
          ? upgrading ? "Save your anonymous shelf." : "Make room to grow."
          : mode === "reset" ? "A fresh start." : "Welcome back."}</h2>
        <p className="auth-intro">A free account opens your study library, syncs saved books and progress, and gives you a private workspace.</p>
        {!services && firebaseConfigured && connectionError && <div className="auth-connection-error" role="alert">
          <p>{connectionError}</p>
          <button type="button" onClick={onRetry}>Retry Firebase connection</button>
        </div>}
        {mode !== "reset" && <button className="google-sign-in" onClick={handleGoogleSignIn} disabled={busy || !services}>
          <span aria-hidden="true">G</span> {upgrading ? "Link Google to your shelf" : "Continue with Google"}</button>}
        {mode !== "reset" && <div className="auth-separator"><span>OR WITH EMAIL</span></div>}
        <form onSubmit={handleSubmit} className="auth-form">
          {(mode === "signup" || mode === "upgrade") && <label>Your name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="name" maxLength={70} /></label>}
          <label>Email address<input value={email} onChange={(event) => setEmail(event.target.value)}
            type="email" autoComplete="email" required /></label>
          {mode !== "reset" && mode !== "upgrade" && <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)}
            type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={6} required /></label>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-success" role="status">{notice}</p>}
          {mode === "upgrade" && <label>Password<input value={password} onChange={(event) => setPassword(event.target.value)}
            type="password" autoComplete="new-password" minLength={6} required /></label>}
          <button className="primary-submit" type="submit" disabled={busy || !firebaseConfigured || !services}>
            {busy ? "One moment…" : !services && firebaseConfigured ? "Connecting to Firebase…" : mode === "signup" ? "Create your free account" : mode === "upgrade" ? "Link and save my shelf" : mode === "reset" ? "Send reset link" : "Sign in"}
          </button>
        </form>
        <div className="auth-switches">
          {mode === "signin" && <><button onClick={() => { setMode("reset"); setError(""); setNotice(""); }}>Forgot password?</button>
            <span>New here?</span><button onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Create a free account</button></>}
          {(mode === "signup" || mode === "upgrade") && <><span>Already have an account?</span>
            {!upgrading && <button onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>Sign in</button>}</>}
          {mode === "reset" && <button onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>Back to sign in</button>}
        </div>
        {!firebaseConfigured && <p className="auth-setup-note">This deployment was built without Firebase configuration{missingFirebaseConfig.length ? ` (${missingFirebaseConfig.join(", ")})` : ""}. Add the missing values to this repository's Actions variables or secrets and rerun the Pages workflow. For local development, set them in .env.local.</p>}
      </section>
    </div>
  );
}

function AccountPage({ user, firebaseReady, onSignOut, onSyncRetry, theme, setTheme, onDeleteAccount }) {
  const { trackFilter, setTrackFilter, persistProfile, updateDisplayName } = useStudy();
  const [name, setName] = useState(user?.displayName || "");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function saveProfile(event) {
    event.preventDefault();
    setStatus("");
    setError("");
    try {
      if (name.trim() !== (user.displayName || "")) {
        await updateDisplayName(name.trim());
      }
      setStatus("Your profile details are saved.");
    } catch (saveError) {
      setError(`Could not update your profile: ${saveError.message}`);
    }
  }

  async function confirmDeleteAccount(event) {
    event.preventDefault();
    if (!window.confirm("Permanently delete your Study Shelf account, saved books, and progress? This cannot be undone.")) return;
    setDeleting(true);
    setError("");
    try {
      await onDeleteAccount(password);
    } catch (deleteError) {
      setError(`Account deletion did not complete: ${deleteError.message}`);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="page-wrap account-page">
      <p className="eyebrow">YOUR ACCOUNT · YOUR SETTINGS</p>
      <div className="page-heading-row"><h1>Your account.<br /><em>Your own pace.</em></h1>
        <p>Manage your sign-in and see what is connected to your private Study Shelf.</p></div>
      <div className="account-status-card"><span className="account-avatar">{(user?.displayName || user?.email || "S").slice(0, 1).toUpperCase()}</span>
        <div><span>SIGNED IN</span><h2>{user?.displayName || user?.email}</h2><p>{user?.email}</p>
          <small>{firebaseReady ? "Your study profile is connected to Firebase." : "Connecting your account…"}</small></div>
        <button onClick={onSignOut}>Sign out</button></div>
      <form className="settings-card" onSubmit={saveProfile}>
        <p className="eyebrow">PERSONALIZE YOUR SPACE</p><h2>Make it feel like yours.</h2>
        <Input label="Display name" value={name} onChange={(event) => setName(event.target.value)} maxLength={70} autoComplete="name" />
        <label>Preferred study path<select value={tracks.some((track) => track.id === trackFilter) ? trackFilter : "PCM"}
          onChange={(event) => {
            const nextStream = event.target.value;
            setTrackFilter(nextStream);
            void persistProfile({ preferredStream: nextStream });
          }}>
          {tracks.map((track) => <option value={track.id} key={track.id}>{track.name}</option>)}
        </select></label>
        <div className="settings-theme"><span>Reading atmosphere</span>
          <ThemeToggle theme={theme} onChange={setTheme} /></div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {status && <p className="auth-success" role="status">{status}</p>}
        <button type="submit" className="primary-submit">Save display name</button>
      </form>
      <div className="account-destination-grid">
        <Link to="/dashboard"><span>01 / YOUR SPACE</span><strong>Workspace ↗</strong></Link>
        <Link to="/dashboard/library"><span>02 / YOUR READING</span><strong>Saved books ↗</strong></Link>
        <Link to="/dashboard/progress"><span>03 / YOUR PROGRESS</span><strong>Study map ↗</strong></Link>
      </div>
      <button className="account-retry" onClick={onSyncRetry}>Retry Firebase connection ↗</button>
      <p className="curriculum-caution">Your account and learning progress are protected by this project's Firebase security rules. To review deployment setup, open <strong>SETUP.md</strong> in the project source.</p>
      <details className="account-delete">
        <summary>Delete my account and data</summary>
        <form onSubmit={confirmDeleteAccount}>
          <p>Deletion removes your saved reading list, topic progress, and Firebase sign-in. Firebase may ask you to sign in again before it permits this sensitive action.</p>
          {user?.providerData?.some((provider) => provider.providerId === "password") &&
            <label>Confirm with your password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>}
          {user?.providerData?.some((provider) => provider.providerId === "google.com") &&
            <p>Google accounts will confirm their identity in a Google sign-in window.</p>}
          <button className="account-delete-button" type="submit" disabled={deleting}>{deleting ? "Deleting account…" : "Permanently delete account"}</button>
        </form>
      </details>
    </section>
  );
}

function PageIntro({ eyebrow, title, description }) {
  return <section className="info-hero page-wrap">
    <p className="eyebrow">{eyebrow}</p>
    <h1>{title}</h1>
    <p>{description}</p>
  </section>;
}

function InfoPage({ kind }) {
  const content = {
    about: {
      eyebrow: "CREDITS & PHILOSOPHY",
      title: <>Study Shelf &amp;<br /><em>its makers.</em></>,
      description: "Study Shelf is created by Tanush Saha to unify trusted textbooks, direct chapter PDFs, and calm syllabus tracking—paired with Aarush Samal's interactive trigonometry suite inside the signed-in workspace.",
      sections: [
        ["Study Shelf — Created by Tanush Saha", "Designed and engineered by Tanush Saha: chapter-indexed NCERT books, GitHub IIT-JEE Chemistry Vault, JEE/NEET archive bridges, Chem Matrix, NTA CBT simulator, 3D active-recall cards, and Focus Studio."],
        ["Trigo Lab & trigo.dpsgv — Created by Aarush Samal", "Visual Trigonometry, Unit Circle explorer, SOHCAHTOA triangle solver, and the integrated trigo.dpsgv portal are authored by Aarush Samal and unlocked inside the signed-in Workspace (/dashboard/trigo)."],
        ["Direct sources, zero hunting", "Every textbook, coaching module, PYQ compilation, and formula sheet links cleanly to its chapter PDF or verified publisher archive without clutter."],
      ],
    },
    privacy: {
      eyebrow: "CLEAR BY DESIGN",
      title: <>Your study life<br /><em>belongs to you.</em></>,
      description: "Study Shelf uses Firebase for accounts and cloud study features. Review the following data practices before creating an account.",
      sections: [
        ["Account and profile", "Firebase Authentication processes sign-in details. Firestore stores a signed-in user’s saved book identifiers, completed topic identifiers, private per-book reading percentages, preferred study path, and focus/day theme so these preferences can sync between devices. Guest bookmarks and topic progress stay in this browser’s local storage."],
        ["Analytics and external sources", "Firebase Analytics loads only when a measurement ID is configured and the browser reports support. External book links are provided by publishers or official sources, which have their own privacy policies."],
        ["Your choices", "You can sign out, remove saved books, and delete your account from workspace settings. Account deletion requires recent authentication and removes this account’s Firestore data before deleting its Firebase sign-in."],
      ],
    },
    terms: {
      eyebrow: "A FEW SHARED EXPECTATIONS",
      title: <>Learn freely.<br /><em>Respect the source.</em></>,
      description: "Use Study Shelf as a guide to learning and discovery. It is not a substitute for official curriculum advice or professional guidance.",
      sections: [
        ["Respect copyright", "Study Shelf links to official or openly available sources and does not authorize redistribution of copyrighted books."],
        ["Use your account responsibly", "Keep your sign-in secure, provide accurate account information, and do not attempt to access another person’s files or disrupt the service."],
        ["Availability and accuracy", "External sources, curricula, and Firebase features can change. Check the original publisher and current education-board materials for authoritative information."],
      ],
    },
  }[kind];

  return <div className="info-page">
    <PageIntro eyebrow={content.eyebrow} title={content.title} description={content.description} />
    <section className="info-sections page-wrap">
      {content.sections.map(([title, text], index) => <Card className="info-card" key={title}>
        <span>0{index + 1} / {kind.toUpperCase()}</span><h2>{title}</h2><p>{text}</p>
      </Card>)}
      {kind === "about" && <Link className="hero-cta" to="/library">Explore the open library <span>↗</span></Link>}
    </section>
  </div>;
}

function BookDetailPage() {
  const { id } = useParams();
  const { savedIds, toggleSaved, openQuickReader } = useStudy();
  const book = [...publicTextbooks, ...openBooks].find((item) => item.id === id);
  const [chapterFilter, setChapterFilter] = useState("");
  const [inlineChapterIdx, setInlineChapterIdx] = useState(null);
  const chapters = useMemo(() => getBookIndex(book), [book]);

  useEffect(() => {
    setChapterFilter("");
    setInlineChapterIdx(null);
  }, [id]);

  if (!book) return <NotFoundPage />;
  const sourceUrl = book.publicPath ? `${import.meta.env.BASE_URL}${book.publicPath}` : book.href;
  const saved = savedIds.includes(book.id);
  const bookDownloadUrl = getBookDownloadUrl(book, chapters[0] || null);
  const bookSameOrigin = isSameOriginDownload(bookDownloadUrl);
  const bookIsRar = Boolean(bookDownloadUrl && /\.rar(\b|&|$)/i.test(bookDownloadUrl));
  const filteredChapters = chapters.filter((ch) =>
    `${ch.number} ${ch.title} ${ch.part || ""}`.toLowerCase().includes(chapterFilter.trim().toLowerCase()),
  );
  const activeInlineChapter = inlineChapterIdx !== null ? chapters[inlineChapterIdx] : null;
  const activeInlineEmbed = activeInlineChapter
    ? activeInlineChapter.inAppProxyUrl || activeInlineChapter.embedUrl
    : null;
  const activeInlineDownload = activeInlineChapter ? getBookDownloadUrl(book, activeInlineChapter) : null;
  const activeInlineSameOrigin = isSameOriginDownload(activeInlineDownload);
  const activeInlineIsRar = Boolean(activeInlineDownload && /\.rar(\b|&|$)/i.test(activeInlineDownload));

  return <section className="book-detail page-wrap">
    <Link className="back-link" to="/library">← Back to the open library</Link>
    <div className="book-detail-grid">
      <div className={`book-detail-cover cover-${book.color}`} aria-hidden="true">
        <span>{book.publisher}</span><strong>{book.cover}</strong><i>✳</i><small>{book.level}</small>
      </div>
      <div className="book-detail-copy">
        <p className="eyebrow">{book.type === "official" ? "OFFICIAL SOURCE"
          : book.type === "reference" ? "REFERENCE BOOK · EDITION SEARCH" : "OPEN / THIRD-PARTY RESOURCE"} · {getBookSubjects(book).join(" · ").toUpperCase()}</p>
        <h1>{book.title}</h1>
        <p className="book-detail-author">By {book.author} · {book.level} · {book.track} · {chapters.length} Chapters Indexed</p>
        <p className="book-detail-description">{book.description}</p>
        <div className="book-detail-actions">
          <button
            type="button"
            className="hero-cta"
            onClick={() => openQuickReader(book, chapters[0] || null)}
          >
            Read Inside App <span>↗</span>
          </button>
          {bookDownloadUrl && (
            <a
              className="hero-secondary-link book-download-link"
              href={bookDownloadUrl}
              download={bookSameOrigin ? "" : undefined}
              target={bookSameOrigin ? undefined : "_blank"}
              rel={bookSameOrigin ? undefined : "noopener noreferrer"}
              onClick={() => soundEngine.playClick()}
            >
              {bookIsRar ? "Download RAR ↓" : "Download Book ↓"}
            </a>
          )}
          {book.directDriveUrl && (
            <a className="hero-secondary-link" href={book.directDriveUrl} target="_blank" rel="noopener noreferrer">
              Direct Google Drive ↗
            </a>
          )}
          <a className="hero-secondary-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
            {book.source || "Open Publisher Source"} ↗
          </a>
          <button className={`bookmark-button ${saved ? "is-saved" : ""}`} onClick={() => toggleSaved(book)} aria-pressed={saved}>
            {saved ? "Saved to your shelf ✳" : "Save this book ＋"}
          </button>
        </div>
        <aside className="source-disclaimer"><strong>Direct Chapter Index &amp; In-App Reader</strong><p>Select any chapter below to view its PDF right inside Study Shelf, or download directly in one click.</p>
          <span>{book.publisher} · {book.href}</span></aside>
      </div>
    </div>

    {/* Inline Book Reader if a chapter is selected */}
    {activeInlineChapter && (
      <section className="detail-inline-reader">
        <div className="detail-inline-reader-head">
          <div>
            <span className="eyebrow">IN-APP CHAPTER READER · CH {activeInlineChapter.number}</span>
            <h3>{activeInlineChapter.title}</h3>
          </div>
          <div className="detail-inline-reader-actions">
            {activeInlineDownload && (
              <a
                href={activeInlineDownload}
                download={activeInlineSameOrigin ? "" : undefined}
                target={activeInlineSameOrigin ? undefined : "_blank"}
                rel={activeInlineSameOrigin ? undefined : "noopener noreferrer"}
                className="reader-action-cta"
              >
                {activeInlineIsRar ? "Download RAR ↓" : "Download PDF ↓"}
              </a>
            )}
            <a
              href={activeInlineChapter.pdfUrl || activeInlineChapter.portalUrl || sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="reader-action-secondary"
            >
              Open Source ↗
            </a>
            <button
              type="button"
              className="reader-nav-btn"
              onClick={() => setInlineChapterIdx(null)}
            >
              Close Reader ✕
            </button>
          </div>
        </div>
        {activeInlineEmbed ? (
          <iframe
            key={activeInlineEmbed}
            src={activeInlineEmbed}
            title={activeInlineChapter.title}
            className="detail-inline-iframe"
            allow="autoplay; fullscreen"
          />
        ) : (
          <div className="detail-inline-external">
            <p>{activeInlineChapter.note || book.description}</p>
            <a
              href={activeInlineChapter.portalUrl || sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hero-cta"
            >
              Open {activeInlineChapter.title} ↗
            </a>
          </div>
        )}
      </section>
    )}

    {/* Full Chapter Index */}
    <section className="detail-chapter-index">
      <div className="dashboard-section-heading">
        <div>
          <p className="eyebrow">BOOK INDEX · {chapters.length} CHAPTERS</p>
          <h2>Jump directly to any <em>chapter.</em></h2>
        </div>
        <input
          type="search"
          value={chapterFilter}
          onChange={(e) => setChapterFilter(e.target.value)}
          placeholder="Filter chapters by title or part..."
          className="detail-chapter-search"
        />
      </div>
      <div className="detail-chapter-grid">
        {filteredChapters.map((ch, idx) => {
          const realIdx = chapters.indexOf(ch);
          const chDownloadUrl = getBookDownloadUrl(book, ch);
          const chSameOrigin = isSameOriginDownload(chDownloadUrl);
          const chIsRar = Boolean(chDownloadUrl && /\.rar(\b|&|$)/i.test(chDownloadUrl));
          return (
            <div key={`${ch.number}-${ch.title}-${idx}`} className="launcher-chapter-row">
              <button
                type="button"
                className="launcher-chapter-main"
                onClick={() => {
                  soundEngine.playClick();
                  setInlineChapterIdx(realIdx);
                }}
              >
                <span className="launcher-ch-num">{ch.number}</span>
                <span className="launcher-ch-copy">
                  <strong>{ch.title}</strong>
                  <small>{ch.part || book.publisher}{ch.inAppProxyUrl || ch.embedUrl ? " · In-App PDF" : " · Direct Link"}</small>
                </span>
                <span className="launcher-ch-go">Read →</span>
              </button>
              <button
                type="button"
                className="launcher-ch-dl"
                onClick={() => openQuickReader(book, ch)}
                title="Open in full reader modal"
              >
                ⤢
              </button>
              {chDownloadUrl && (
                <a
                  href={chDownloadUrl}
                  download={chSameOrigin ? "" : undefined}
                  target={chSameOrigin ? undefined : "_blank"}
                  rel={chSameOrigin ? undefined : "noopener noreferrer"}
                  className="launcher-ch-dl"
                  title={`Download ${ch.title}`}
                  onClick={() => soundEngine.playClick()}
                >
                  {chIsRar ? "RAR ↓" : chSameOrigin ? "PDF ↓" : "GET ↓"}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>

    <section className="related-books"><div className="dashboard-section-heading"><div><p className="eyebrow">KEEP FOLLOWING THE THREAD</p><h2>More from this <em>shelf.</em></h2></div><Link to="/library">Browse everything ↗</Link></div>
      <div className="book-grid">{[...publicTextbooks, ...openBooks].filter((item) => item.id !== book.id && item.track === book.track).slice(0, 3)
        .map((item, index) => <BookCard key={item.id} book={item} saved={savedIds.includes(item.id)} onToggle={toggleSaved} onQuickRead={openQuickReader} style={{ "--card-index": index }} />)}</div>
    </section>
  </section>;
}

function NotFoundPage() {
  return <section className="not-found page-wrap"><p className="eyebrow">THIS CHAPTER ISN’T IN THE BOOK</p>
    <h1>Try another<br /><em>page.</em></h1><Link className="hero-cta" to="/">Go to the home page ↗</Link></section>;
}

function HomeRoute() {
  const study = useStudy();
  const navigate = useNavigate();
  return <HomePage savedCount={study.savedIds.length} savedIds={study.savedIds} onToggleSaved={study.toggleSaved}
    completedCount={study.completedCount} user={study.user} onQuickRead={study.openQuickReader}
    onInspectVolume={(bookId) => navigate(`/book/${bookId}`)}
    onChooseTrack={(stream) => {
      study.setTrackFilter(stream);
      navigate("/dashboard/progress");
    }} onSearchSources={(query) => navigate(`/library?q=${encodeURIComponent(query)}`)} />;
}

function LibraryRoute() {
  const study = useStudy();
  return <BookPage savedIds={study.savedIds} onToggleSaved={study.toggleSaved} onQuickRead={study.openQuickReader} />;
}

function NotesRoute() {
  const study = useStudy();
  return <NotesLibrary onQuickRead={study.openQuickReader} />;
}

function CoachingRoute() {
  const study = useStudy();
  return <CoachingMaterial onQuickRead={study.openQuickReader} />;
}

function PYQRoute() {
  const study = useStudy();
  return <PYQExplorer onQuickRead={study.openQuickReader} />;
}

function TestSeriesRoute() {
  const study = useStudy();
  return <TestSeries onQuickRead={study.openQuickReader} />;
}

function TrigoRoute() {
  return <TrigoStudio />;
}

function DrillRoute() {
  return <CBTDrill />;
}

function ChemRoute() {
  return <ChemNexus />;
}

function AuthRoute({ mode }) {
  const study = useStudy();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname || "/dashboard";
  const wantsTrigo = from === "/dashboard/trigo";
  if (study.user && !study.user.isAnonymous) return <Navigate to={from} replace />;
  return <div className="auth-page">
    <div className="auth-page-note"><p className="eyebrow">YOUR SPACE, YOUR PACE</p><h1>{wantsTrigo ? <>Sign in for<br /><em>Trigo Lab.</em></> : <>A shelf that<br /><em>knows your place.</em></>}</h1>
      <p>{wantsTrigo ? "Sign in to open Trigo Lab & trigo.dpsgv (by Aarush Samal) alongside your saved books, 3D flashcards, and study notes." : "Save a good source, write private book notes, flip 3D recall cards, and unlock Trigo Lab by Aarush Samal."}</p></div>
    <AuthDialog services={study.firebaseServices} currentUser={study.user} connectionError={study.syncError}
      onRetry={study.retryFirebase} initialMode={mode}
      onClose={() => navigate("/", { replace: true })}
    />
  </div>;
}

function RequireAuth() {
  const { user, firebaseReady } = useStudy();
  const location = useLocation();
  if (firebaseConfigured && !firebaseReady) return <div className="page-loading" role="status">Connecting to your private shelf…</div>;
  if (!user || user.isAnonymous) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

function DashboardLayout() {
  const { user, onSignOut, theme, setTheme } = useStudy();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const navItems = [
    ["/dashboard", "Overview", "⌂", true],
    ["/dashboard/library", "My library", "▤"],
    ["/dashboard/progress", "Study map & Focus", "↗"],
    ["/dashboard/trigo", "Trigo Lab (Aarush)", "△"],
    ["/dashboard/settings", "Settings", "⚙"],
  ];
  return <div className="dashboard-shell">
    <aside className="dashboard-sidebar" aria-label="Workspace navigation">
      <Link to="/dashboard" className="sidebar-brand"><span className="brand-icon">s.</span><span>your workspace<small>STUDY SHELF · TANUSH SAHA</small></span></Link>
      <p className="sidebar-label">YOUR SPACE</p>
      <nav>{navItems.map(([path, label, icon, exact]) => <Link key={path} to={path}
        className={`sidebar-link ${location.pathname === path || (!exact && location.pathname.startsWith(`${path}/`)) ? "is-active" : ""}`}
        aria-current={location.pathname === path ? "page" : undefined}><span aria-hidden="true">{icon}</span>{label}</Link>)}</nav>
      <div className="sidebar-bottom"><Link to="/library">Discover books <span>↗</span></Link>
        <p>TRIGO LAB BY AARUSH SAMAL</p></div>
    </aside>
    <div className="dashboard-main">
      <header className="dashboard-topbar">
        <form className="workspace-search" role="search" onSubmit={(event) => {
          event.preventDefault();
          navigate(`/library?q=${encodeURIComponent(query.trim())}`);
        }}><label className="sr-only" htmlFor="workspace-search">Search books and subjects</label>
          <input id="workspace-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search books, subjects, ideas…" />
          <button type="submit" aria-label="Search">⌕</button></form>
        <div className="workspace-tools">
          <ThemeToggle theme={theme} onChange={setTheme} />
          <Link className="workspace-profile" to="/dashboard/settings" aria-label={`Settings for ${user?.displayName || user?.email}`}>
            {(user?.displayName || user?.email || "S").slice(0, 1).toUpperCase()}</Link>
          <button className="workspace-signout" onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      <div className="dashboard-content"><Outlet /></div>
    </div>
    <nav className="dashboard-mobile-nav" aria-label="Workspace navigation">
      {navItems.map(([path, label, icon]) => <Link key={path} to={path}
        aria-current={location.pathname === path ? "page" : undefined}><span>{icon}</span>{label}</Link>)}
    </nav>
  </div>;
}

function DashboardOverviewRoute() {
  const { user, savedIds, completedIds, completedCount, firebaseReady, syncError } = useStudy();
  const totalUnits = courses.reduce((sum, course) => sum + course.units.length, 0);
  const completion = totalUnits ? Math.round((completedCount / totalUnits) * 100) : 0;
  const activeSubjects = [...new Set(courses.filter((course) => course.units.some((unit) => completedIds.includes(unit.id)))
    .map((course) => course.subject))];

  return <>
    <DashboardPage user={user} savedCount={savedIds.length} completedIds={completedIds} completedCount={completedCount}
      firebaseReady={firebaseReady} syncError={syncError} />
    <section className="dashboard-insights page-wrap">
      <div className="dashboard-section-heading"><div><p className="eyebrow">YOUR MOMENTUM</p><h2>Small steps add <em>up.</em></h2></div>
        <Link to="/dashboard/progress">Open study progress &amp; 3D flashcards ↗</Link></div>
      <div className="insight-grid">
        <Card className="insight-card"><span>OVERALL STUDY MAP</span>
          <div className="progress-ring" role="img" aria-label={`${completion}% of study topics complete`}
            style={{ "--progress-angle": `${completion * 3.6}deg` }}><span>{completion}%</span></div>
          <ProgressBar value={completion} label="Overall study map completion" />
          <p>{completedCount} of {totalUnits} learning points marked complete.</p></Card>
        <Card className="insight-card"><span>SUBJECTS IN MOTION</span><strong>{activeSubjects.length.toString().padStart(2, "0")}</strong>
          <p>{activeSubjects.length ? activeSubjects.join(" · ") : "Your first subject is waiting for you."}</p></Card>
        <Card className="insight-card insight-saved"><span>SAVED FOR LATER</span>
          <strong>{savedIds.length.toString().padStart(2, "0")}</strong>
          <p>{savedIds.length ? "Titles & study notes in your personal library." : "Save useful books from Library and find them here."}</p>
          <Link to="/dashboard/library">Open your saved books ↗</Link>
        </Card>
      </div>
    </section>
  </>;
}

function DashboardLibraryRoute() {
  const { savedIds, toggleSaved, openQuickReader, savedBookNotes, saveBookNote } = useStudy();
  return <BookPage savedIds={savedIds} onToggleSaved={toggleSaved} onQuickRead={openQuickReader}
    privateLibrary initialSavedOnly={savedIds.length > 0}
    savedBookNotes={savedBookNotes} onSaveBookNote={saveBookNote} />;
}

function DashboardProgressRoute() {
  const navigate = useNavigate();
  const { trackFilter, setTrackFilter, completedIds, toggleUnit, user, navigateToLogin, savedIds, bookProgress, updateBookProgress } = useStudy();
  return <>
    <TopicPage trackFilter={trackFilter} onTrackChange={setTrackFilter} completedIds={completedIds}
      onToggle={toggleUnit} firebaseUser={user} onSignIn={navigateToLogin} />
    <FlashcardDeck3D userId={user?.uid} />
    <FocusStudio onSearchSources={(query) => navigate(`/library?q=${encodeURIComponent(query)}`)} />
    <BookProgressPanel savedIds={savedIds} records={bookProgress} onChange={updateBookProgress} />
  </>;
}

function BookProgressPanel({ savedIds, records, onChange }) {
  const savedBooks = [...publicTextbooks, ...openBooks].filter((book) => savedIds.includes(book.id));
  const recent = savedBooks.filter((book) => records[book.id]?.updatedAt)
    .sort((a, b) => new Date(records[b.id].updatedAt?.toDate?.() || records[b.id].updatedAt)
      - new Date(records[a.id].updatedAt?.toDate?.() || records[a.id].updatedAt));
  return <section className="book-progress-panel page-wrap">
    <div className="dashboard-section-heading"><div><p className="eyebrow">YOUR READING PROGRESS</p>
      <h2>Read a little.<br /><em>Mark your place.</em></h2></div>
      <p>Update a saved book’s progress whenever it feels useful. This is a private manual note, not a reading tracker.</p></div>
    {!savedBooks.length ? <EmptyState title="Save a book to track your reading.">
      Your book-level progress appears here after you add a title to your library.
    </EmptyState> : <>
      {recent.length > 0 && <p className="reading-activity-note">RECENTLY UPDATED · {recent.slice(0, 3).map((book) => book.title).join(" · ")}</p>}
      <div className="book-progress-list">{savedBooks.map((book) => {
        const percent = records[book.id]?.percent || 0;
        return <article className="book-progress-row" key={book.id}>
          <div className="book-progress-meta"><span>{book.subject} · {book.level}</span><strong>{book.title}</strong></div>
          <label><span className="sr-only">Reading progress for {book.title}</span>
            <input type="range" min="0" max="100" step="5" value={percent}
              onChange={(event) => onChange(book.id, Number(event.target.value))} aria-valuetext={`${percent}% read`} />
          </label>
          <ProgressBar value={percent} label={`${book.title} reading progress`} />
          <strong className="book-progress-value">{percent}%</strong>
        </article>;
      })}</div>
    </>}
  </section>;
}

function SettingsRoute() {
  const study = useStudy();
  return <AccountPage user={study.user} firebaseReady={study.firebaseReady} onSignOut={study.onSignOut}
    onSyncRetry={study.retryFirebase} theme={study.theme} setTheme={study.setTheme}
    onDeleteAccount={study.deleteAccount} />;
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const guestProfile = useMemo(readGuestProfile, []);
  const [savedIds, setSavedIds] = useState(guestProfile.savedBookIds);
  const [completedIds, setCompletedIds] = useState(guestProfile.completedUnitIds);
  const [bookProgress, setBookProgress] = useState({});
  const [savedBookNotes, setSavedBookNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("study-shelf-book-notes:guest") || "{}");
    } catch {
      return {};
    }
  });
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [quickReadState, setQuickReadState] = useState(null);
  const [isAudioMuted, setIsAudioMuted] = useState(() => soundEngine.isMuted());

  // Fixed entered state: respect session persistence and don't trap deep link reloads
  const [entered, setEntered] = useState(() => {
    try {
      return (
        sessionStorage.getItem("study-shelf:entered") === "1" ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        window.location.pathname.length > 2
      );
    } catch {
      return false;
    }
  });

  const handleEntry = useCallback(() => {
    setEntered(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    try {
      sessionStorage.removeItem("study-shelf:entered");
    } catch {}
    setEntered(false);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = soundEngine.toggleMute();
    setIsAudioMuted(next);
  }, []);

  // Global Ctrl+K / Cmd+K search palette listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  const [user, setUser] = useState(null);
  const [, setDisplayNameRefresh] = useState("");
  const [firebaseServices, setFirebaseServices] = useState(null);
  const [firebaseReady, setFirebaseReady] = useState(!firebaseConfigured);
  const [syncError, setSyncError] = useState("");
  const [trackFilter, setTrackFilter] = useState("all");
  const [connectionAttempt, setConnectionAttempt] = useState(0);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("study-shelf-theme") === "day" ? "day" : "focus";
    } catch (error) {
      console.error("Could not read your theme preference.", error);
      return "focus";
    }
  });
  const savedIdsRef = useRef(savedIds);
  const completedIdsRef = useRef(completedIds);
  const guestProfileRef = useRef(guestProfile);
  savedIdsRef.current = savedIds;
  completedIdsRef.current = completedIds;

  const allUnitIds = useMemo(() => courses.flatMap((course) => course.units.map((unit) => unit.id)), []);
  const completedCount = completedIds.filter((id) => allUnitIds.includes(id)).length;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("study-shelf-theme", theme);
    } catch (error) {
      console.error("Could not save your theme preference.", error);
    }
    if (user && firebaseServices && firebaseReady) void persistProfile({ theme });
  }, [firebaseReady, firebaseServices, theme, user]);

  useEffect(() => {
    try {
      writeGuestProfile({ savedBookIds: savedIds, completedUnitIds: completedIds });
    } catch (error) {
      setSyncError(error.message);
    }
  }, [completedIds, savedIds]);

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    let active = true;
    let unsubscribe;

    loadFirebase().then((services) => {
      if (!active) return;
      setFirebaseServices(services);
      unsubscribe = services.onAuthStateChanged(services.auth, async (currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setDisplayNameRefresh(currentUser?.displayName || "");
        if (!currentUser) {
          setBookProgress({});
          setFirebaseReady(true);
          return;
        }

        setBookProgress({});
        setFirebaseReady(false);
        setSyncError("");
        const profileRef = services.doc(services.db, "users", currentUser.uid);
        try {
          const profileSnapshot = await services.getDoc(profileRef);
          const cloudProfile = profileSnapshot.exists() ? profileSnapshot.data() : {};
          if (cloudProfile.theme === "day" || cloudProfile.theme === "focus") setTheme(cloudProfile.theme);
          if (tracks.some((track) => track.id === cloudProfile.preferredStream)) setTrackFilter(cloudProfile.preferredStream);
          const legacySavedSnapshot = await services.getDocs(
            services.collection(services.db, "users", currentUser.uid, "savedBooks"),
          );
          const bookProgressSnapshot = await services.getDocs(
            services.collection(services.db, "users", currentUser.uid, "bookProgress"),
          );
          const nextBookProgress = Object.fromEntries(bookProgressSnapshot.docs.map((entry) => [entry.id, entry.data()]));
          const cloudNotes = Object.fromEntries(
            legacySavedSnapshot.docs
              .map((entry) => [entry.id, entry.data()?.note || ""])
              .filter(([, n]) => Boolean(n)),
          );
          let localNotes = {};
          try {
            localNotes = JSON.parse(localStorage.getItem(`study-shelf-book-notes:${currentUser.uid}`) || "{}");
          } catch {}
          setSavedBookNotes({ ...localNotes, ...cloudNotes });
          const legacySavedIds = legacySavedSnapshot.docs.map((savedBook) => savedBook.id);
          const nextSaved = [...new Set([
            ...(Array.isArray(cloudProfile.savedBookIds) ? cloudProfile.savedBookIds : []),
            ...legacySavedIds,
            ...savedIdsRef.current,
          ])];
          const nextCompleted = [...new Set([...(cloudProfile.completedUnitIds || []), ...completedIdsRef.current])];
          if (!active) return;
          setSavedIds(nextSaved);
          setCompletedIds(nextCompleted);
          setBookProgress(nextBookProgress);
          writeGuestProfile({ savedBookIds: nextSaved, completedUnitIds: nextCompleted });
          await services.setDoc(profileRef, {
            savedBookIds: nextSaved,
            completedUnitIds: nextCompleted,
            updatedAt: services.serverTimestamp(),
          }, { merge: true });
          if (active) setFirebaseReady(true);
        } catch (error) {
          if (!active) return;
          setSyncError(`Your cloud shelf could not be loaded or merged: ${error.message} Your local books are still available.`);
          setFirebaseReady(true);
        }
      }, (error) => {
        if (!active) return;
        setSyncError(`Firebase authentication failed: ${error.message}`);
        setFirebaseReady(true);
      });
    }).catch((error) => {
      if (!active) return;
      setSyncError(`Firebase could not be initialized: ${error.message}`);
      setFirebaseReady(true);
    });

    return () => { active = false; unsubscribe?.(); };
  }, [connectionAttempt]);

  async function persistProfile(patch) {
    if (!firebaseConfigured || !user || !firebaseServices) return;
    if (!firebaseReady) {
      setSyncError("Your Firebase profile is still syncing. Try again shortly.");
      return;
    }
    try {
      await firebaseServices.setDoc(
        firebaseServices.doc(firebaseServices.db, "users", user.uid),
        { ...patch, updatedAt: firebaseServices.serverTimestamp() },
        { merge: true },
      );
      setSyncError("");
    } catch (error) {
      setSyncError(`Could not sync this change: ${error.message} It is still saved in this browser.`);
    }
  }

  function toggleSaved(book) {
    const isRemoving = savedIds.includes(book.id);
    const next = isRemoving
      ? savedIds.filter((id) => id !== book.id)
      : [...savedIds, book.id];
    setSavedIds(next);
    if (!user) guestProfileRef.current = { ...guestProfileRef.current, savedBookIds: next };
    void persistProfile({ savedBookIds: next });
    if (isRemoving && user && firebaseServices && firebaseReady) {
      void firebaseServices.deleteDoc(firebaseServices.doc(firebaseServices.db, "users", user.uid, "savedBooks", book.id)).catch(() => {});
    }
  }

  async function saveBookNote(bookId, note) {
    const cleaned = String(note || "").slice(0, 1000);
    setSavedBookNotes((prev) => {
      const next = { ...prev, [bookId]: cleaned };
      try {
        localStorage.setItem(`study-shelf-book-notes:${user?.uid || "guest"}`, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (user && firebaseServices && firebaseReady) {
      try {
        await firebaseServices.setDoc(
          firebaseServices.doc(firebaseServices.db, "users", user.uid, "savedBooks", bookId),
          { note: cleaned, updatedAt: firebaseServices.serverTimestamp() },
          { merge: true },
        );
      } catch (err) {
        setSyncError(`Could not save note to cloud: ${err.message}`);
      }
    }
  }

  function toggleUnit(unitId) {
    const next = completedIds.includes(unitId)
      ? completedIds.filter((id) => id !== unitId)
      : [...completedIds, unitId];
    setCompletedIds(next);
    if (!user) guestProfileRef.current = { ...guestProfileRef.current, completedUnitIds: next };
    void persistProfile({ completedUnitIds: next });
  }

  async function updateBookProgress(bookId, percent) {
    if (!user || !firebaseServices || !firebaseReady) {
      setSyncError("Your Firebase account is still connecting. Try again shortly.");
      return;
    }
    const safePercent = Math.min(100, Math.max(0, Math.round(percent / 5) * 5));
    const previous = bookProgress[bookId];
    setBookProgress((current) => ({ ...current, [bookId]: { percent: safePercent, updatedAt: new Date() } }));
    try {
      await firebaseServices.setDoc(
        firebaseServices.doc(firebaseServices.db, "users", user.uid, "bookProgress", bookId),
        { percent: safePercent, updatedAt: firebaseServices.serverTimestamp() },
      );
      setSyncError("");
    } catch (error) {
      setBookProgress((current) => {
        const next = { ...current };
        if (previous) next[bookId] = previous;
        else delete next[bookId];
        return next;
      });
      setSyncError(`Could not save reading progress: ${error.message}`);
    }
  }

  async function handleSignOut() {
    if (!firebaseServices) return;
    const guestProfileAtSignOut = guestProfileRef.current;
    try {
      await firebaseServices.signOut(firebaseServices.auth);
      setSavedIds(guestProfileAtSignOut.savedBookIds);
      setCompletedIds(guestProfileAtSignOut.completedUnitIds);
      setSyncError("");
    } catch (error) {
      setSyncError(`Could not sign out: ${error.message}`);
    }
  }

  async function deleteAccount(password) {
    if (!user || !firebaseServices) throw new Error("Your Firebase account is not ready.");
    const providers = user.providerData.map((provider) => provider.providerId);
    if (providers.includes("password")) {
      if (!password) throw new Error("Enter your password to confirm account deletion.");
      const credential = firebaseServices.EmailAuthProvider.credential(user.email, password);
      await firebaseServices.reauthenticateWithCredential(user, credential);
    } else if (providers.includes("google.com")) {
      await firebaseServices.reauthenticateWithPopup(user, new firebaseServices.GoogleAuthProvider());
    } else {
      throw new Error("This sign-in provider does not yet support secure account deletion in the app.");
    }

    for (const collectionName of ["books", "savedBooks", "bookProgress"]) {
      const collectionRef = firebaseServices.collection(firebaseServices.db, "users", user.uid, collectionName);
      const snapshot = await firebaseServices.getDocs(collectionRef);
      for (const document of snapshot.docs) await firebaseServices.deleteDoc(document.ref);
    }

    await firebaseServices.deleteDoc(firebaseServices.doc(firebaseServices.db, "users", user.uid));
    await firebaseServices.deleteUser(user);
    setSavedIds([]);
    setCompletedIds([]);
    guestProfileRef.current = { savedBookIds: [], completedUnitIds: [] };
    writeGuestProfile(guestProfileRef.current);
    navigate("/", { replace: true });
  }

  async function updateDisplayName(displayName) {
    if (!user || !firebaseServices) throw new Error("Your Firebase account is not ready.");
    await firebaseServices.updateProfile(user, { displayName });
    setDisplayNameRefresh(displayName);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    const titles = {
      "/": "Study Shelf — Find your next great book",
      "/library": "Discover books — Study Shelf",
      "/notes": "Notes & Formulas — Study Shelf",
      "/coaching": "Coaching Material — Study Shelf",
      "/pyq": "Past papers — Study Shelf",
      "/tests": "Mock Test Series — Study Shelf",
      "/drill": "CBT Exam Drill & Sprint — Study Shelf",
      "/chem": "Chem Matrix & Periodic Table — Study Shelf",
      "/about": "About & Credits — Study Shelf",
      "/privacy": "Privacy — Study Shelf",
      "/terms": "Terms — Study Shelf",
      "/login": "Sign in — Study Shelf",
      "/signup": "Create your workspace — Study Shelf",
      "/dashboard": "Your workspace — Study Shelf",
      "/dashboard/library": "Your library — Study Shelf",
      "/dashboard/progress": "Study map & 3D Cards — Study Shelf",
      "/dashboard/trigo": "Trigo Lab (by Aarush Samal) — Study Shelf",
      "/dashboard/settings": "Workspace settings — Study Shelf",
    };
    document.title = titles[location.pathname] || (location.pathname.startsWith("/book/") ? "Book details — Study Shelf" : "Page not found — Study Shelf");
  }, [location.pathname]);

  const studyValue = {
    user, firebaseServices, firebaseReady, syncError, savedIds, completedIds, bookProgress, completedCount,
    savedBookNotes, saveBookNote,
    trackFilter, setTrackFilter, toggleSaved, toggleUnit, onSignOut: handleSignOut,
    deleteAccount, persistProfile, updateBookProgress,
    updateDisplayName,
    openQuickReader: (book, chapter = null) => setQuickReadState({ book, chapter }),
    retryFirebase: () => { setSyncError(""); setFirebaseReady(false); setConnectionAttempt((value) => value + 1); },
    theme, setTheme, navigateToLogin: () => navigate("/login"),
  };

  useEffect(() => {
    if (!location.hash.startsWith("#/")) return;
    const [legacyPath, query = ""] = location.hash.slice(1).split("?");
    const redirects = {
      "/": "/",
      "/dashboard": "/dashboard",
      "/topics": "/dashboard/progress",
      "/library": "/library",
      "/saved": "/dashboard/library",
      "/shelf": "/dashboard/library",
      "/account": "/dashboard/settings",
    };
    const destination = redirects[legacyPath];
    if (destination) navigate(`${destination}${query ? `?${query}` : ""}`, { replace: true });
  }, [location.hash, navigate]);

  return (
    <StudyContext.Provider value={studyValue}>
      {entered ? (
        <>
          <MotionEffects />
          <CustomCursor />
          <Header
            user={user}
            route={location.pathname}
            savedCount={savedIds.length}
            onSignOut={handleSignOut}
            syncError={syncError}
            onOpenCommandPalette={() => setIsCmdOpen(true)}
            onToggleAudio={handleToggleAudio}
            isAudioMuted={isAudioMuted}
          />
          <main id="top">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="page-transition"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
          <Footer user={user} onReplayIntro={handleReplayIntro} />
          <CommandPalette isOpen={isCmdOpen} onClose={() => setIsCmdOpen(false)} />
          <QuickReaderModal
            book={quickReadState?.book || null}
            initialChapter={quickReadState?.chapter || null}
            isOpen={Boolean(quickReadState?.book)}
            onClose={() => setQuickReadState(null)}
            isSaved={savedIds.includes(quickReadState?.book?.id)}
            onToggleSaved={toggleSaved}
          />
        </>
      ) : (
        <EntrySequence onEnter={handleEntry} />
      )}
    </StudyContext.Provider>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Study Shelf could not find its root element.");
const root = createRoot(rootElement);
const router = createBrowserRouter([{
  path: "/",
  element: <App />,
  errorElement: <NotFoundPage />,
  children: [
    { index: true, element: <HomeRoute /> },
    { path: "library", element: <LibraryRoute /> },
    { path: "notes", element: <NotesRoute /> },
    { path: "coaching", element: <CoachingRoute /> },
    { path: "pyq", element: <PYQRoute /> },
    { path: "tests", element: <TestSeriesRoute /> },
    { path: "drill", element: <DrillRoute /> },
    { path: "trigo", element: <Navigate to="/dashboard/trigo" replace /> },
    { path: "chem", element: <ChemRoute /> },
    { path: "community", element: <Navigate to="/library" replace /> },
    { path: "book/:id", element: <BookDetailPage /> },
    { path: "about", element: <InfoPage kind="about" /> },
    { path: "privacy", element: <InfoPage kind="privacy" /> },
    { path: "terms", element: <InfoPage kind="terms" /> },
    { path: "login", element: <AuthRoute mode="signin" /> },
    { path: "signup", element: <AuthRoute mode="signup" /> },
    {
      path: "dashboard",
      element: <RequireAuth />,
      children: [{
        element: <DashboardLayout />,
        children: [
          { index: true, element: <DashboardOverviewRoute /> },
          { path: "library", element: <DashboardLibraryRoute /> },
          { path: "progress", element: <DashboardProgressRoute /> },
          { path: "trigo", element: <TrigoRoute /> },
          { path: "shelf", element: <Navigate to="/dashboard/library" replace /> },
          { path: "settings", element: <SettingsRoute /> },
        ],
      }],
    },
    { path: "*", element: <NotFoundPage /> },
  ],
}], { basename: import.meta.env.BASE_URL });
root.render(<React.StrictMode><RouterProvider router={router} /></React.StrictMode>);
document.getElementById("deployment-fallback")?.remove();

if (import.meta.hot) {
  import.meta.hot.dispose(() => root.unmount());
}
