import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { openBooks } from "../books.js";
import { publicTextbooks } from "../curriculum.js";
import { getBookIndex, getBookDownloadUrl, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

const ALL_BOOKS = [...publicTextbooks, ...openBooks];

const LAUNCHER_GROUPS = [
  { id: "XI", label: "NCERT Class XI" },
  { id: "XII", label: "NCERT Class XII" },
  { id: "REF", label: "JEE & NEET Books / Modules" },
  { id: "GITHUB_VAULT", label: "GitHub Vault (114 Books)" },
];

const DIRECT_ARCHIVE_SPOTS = [
  {
    tag: "JEE ARCHIVE · PW",
    title: "Physics Wallah Modules & DPPs",
    desc: "Direct Arjuna, Lakshya & Prayas batch material + SKC Sir Physics Crush.",
    primaryLabel: "Open PW on JEE Archive ↗",
    primaryHref: "https://jeearchive.in/material/pw-material",
    secondaryLabel: "Direct Drive Folder ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1fQrQP3UP6dfZL1xqaBQvIo1g2TgNyiJ-?usp=drive_link",
  },
  {
    tag: "JEE & NEET ARCHIVE · ALLEN",
    title: "ALLEN Kota Classroom Modules",
    desc: "Topicwise O1/O2/S1/S2 sheets and complete NEET PCB DLP bundle.",
    primaryLabel: "JEE ALLEN Material ↗",
    primaryHref: "https://jeearchive.in/material/allen-material",
    secondaryLabel: "NEET ALLEN Drive ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1YG4TzRkp2BZrUMu6VmB5qAHoImkrHKlV?usp=drive_link",
  },
  {
    tag: "JEE ARCHIVE · MATHS",
    title: "The Black Book (Book + Solutions)",
    desc: "Vikas Gupta Advanced Mathematics direct Google Drive PDF & solutions.",
    primaryLabel: "Open Question PDF ↗",
    primaryHref: "https://drive.google.com/file/d/1XsEiWB0-F4OzLaMZ6EeLXlLBRneFtfth/view?usp=drive_link",
    secondaryLabel: "Solutions PDF ↗",
    secondaryHref: "https://drive.google.com/file/d/1TLflUIIqh-b4krWwB-frF_KE7nsFd8KC/view?usp=drive_link",
  },
  {
    tag: "JEE ARCHIVE · RESO & FIITJEE",
    title: "Resonance DLP & FIITJEE GMP",
    desc: "Kota Rank Booster sheets and Grand Masters Package direct Drive folders.",
    primaryLabel: "Resonance Drive ↗",
    primaryHref: "https://drive.google.com/drive/folders/1nOTrCt86deQXleudP2_3uzUYlBoRlYy6?usp=drive_link",
    secondaryLabel: "FIITJEE Drive ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1kKxRVeBbbDaLre79u4EfkL9VbKa6SAUV?usp=drive_link",
  },
  {
    tag: "NEET ARCHIVE · BIO & SHORT NOTES",
    title: "NEET Biology Notes & Short Notes",
    desc: "Word-to-word NCERT Biology notes, diagrams, and PCB short notes Drive.",
    primaryLabel: "NEET Bio Notes ↗",
    primaryHref: "https://neetarchive.in/notes/biology/biology-notes",
    secondaryLabel: "PCB Short Notes Drive ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1JlmbGcp0rp0FTk5ayQAxciGdAzzZwvlV?usp=drive_link",
  },
  {
    tag: "NEET ARCHIVE · TESTS & PYQS",
    title: "Aakash AIATS, PW Tests & 37 Yr PYQ",
    desc: "Direct NEET/AIPMT chapterwise PYQs, Aakash AIATS, and PW Rankers papers.",
    primaryLabel: "NEET PYQs ↗",
    primaryHref: "https://neetarchive.in/pyq",
    secondaryLabel: "Aakash AIATS Drive ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1AhtqEsljlaJoht7XpppDsAo-vQgEO14m?usp=sharing",
  },
  {
    tag: "JEE ARCHIVE · PYQS & TESTS",
    title: "JEE Main / Adv PYQs & MathonGo",
    desc: "2002–2025 JEE Main chapterwise PYQs, IIT papers, and MathonGo test series.",
    primaryLabel: "JEE Main PYQs ↗",
    primaryHref: "https://jeearchive.in/pyq/jee-mains-chapterwise-pyq",
    secondaryLabel: "MathonGo Tests Drive ↗",
    secondaryHref: "https://drive.google.com/drive/folders/1SUir2hhGur6GuNLg0nTjWLzYQMKiUFcs?usp=sharing",
  },
  {
    tag: "TRIGO LAB · BY AARUSH SAMAL",
    title: "Trigo Lab & trigo.dpsgv",
    desc: "Built by Aarush Samal. Unit-circle explorer, SOHCAHTOA solver, and live trigo.dpsgv portal inside your signed-in Study Shelf workspace.",
    primaryLabel: "Open trigo.dpsgv ↗",
    primaryHref: "https://trigo-aarush.netlify.app/trigo.dpsgv/",
    internalTo: "/dashboard/trigo",
    internalLabel: "Open in Workspace (Sign in) →",
  },
];

export function HomeChapterLauncher({ onQuickRead, showArchiveHub = false }) {
  const [group, setGroup] = useState("XI");
  const [selectedBookId, setSelectedBookId] = useState("physics-ncert");
  const [chapterQuery, setChapterQuery] = useState("");

  const groupBooks = useMemo(() => {
    if (group === "XI") {
      return [...publicTextbooks.filter((b) => b.grade === "XI"), ...openBooks.filter((b) => b.id === "ncert-cs-11")];
    }
    if (group === "XII") {
      return [...publicTextbooks.filter((b) => b.grade === "XII"), ...openBooks.filter((b) => b.id === "ncert-cs-12")];
    }
    if (group === "GITHUB_VAULT") {
      return openBooks.filter(
        (b) => b.id === "tanush-iit-jee-chemistry-vault" || b.id.startsWith("gh-"),
      );
    }
    return openBooks.filter((b) =>
      [
        "hcv-physics-vol1",
        "hcv-physics-vol2",
        "irodov-problems-general-physics",
        "ms-chauhan-organic-chemistry-adv",
        "n-awasthi-physical-chemistry-adv",
        "black-book-maths-vikas-gupta",
        "pw-prayas-yakeen-modules",
        "allen-classroom-material-complete",
        "resonance-dlp-rank-booster",
        "fiitjee-gmp-modules",
        "aakash-aiats-momentum-modules",
        "sl-loney-plane-trigonometry-complete",
        "sl-loney-coordinate-geometry-complete",
        "hall-knight-higher-algebra-complete",
        "feynman-vol-1",
        "feynman-vol-2",
        "euclid-elements-byrne",
        "ncert-class9-maths",
        "ncert-class10-maths",
        "sl-arora-physics-archive",
        "amit-m-aggarwal-skills-maths",
      ].includes(b.id),
    );
  }, [group]);

  const activeBook = useMemo(() => {
    return groupBooks.find((b) => b.id === selectedBookId) || groupBooks[0] || ALL_BOOKS[0];
  }, [groupBooks, selectedBookId]);

  const activeChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    if (q) {
      // Cross-book chapter search across all indexed books
      const results = [];
      for (const b of ALL_BOOKS) {
        const idx = getBookIndex(b);
        for (const ch of idx) {
          if (`${b.title} ${b.subject} ${ch.title} ${ch.part || ""}`.toLowerCase().includes(q)) {
            results.push({ book: b, ch });
            if (results.length >= 24) return results;
          }
        }
      }
      return results;
    }
    return getBookIndex(activeBook).map((ch) => ({ book: activeBook, ch }));
  }, [activeBook, chapterQuery]);

  const switchGroup = (nextGroup) => {
    soundEngine.playClick();
    setGroup(nextGroup);
    setChapterQuery("");
    if (nextGroup === "XI") setSelectedBookId("physics-ncert");
    else if (nextGroup === "XII") setSelectedBookId("ncert-physics-12");
    else if (nextGroup === "GITHUB_VAULT") setSelectedBookId("tanush-iit-jee-chemistry-vault");
    else setSelectedBookId("hcv-physics-vol1");
  };

  const activeBookDownload = getBookDownloadUrl(activeBook, activeChapters[0]?.ch || null);

  return (
    <>
      {/* 2-Click Book & Chapter PDF Index Launcher */}
      <section className="home-chapter-launcher page-wrap" id="chapter-launcher" data-reveal>
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">
              2-CLICK CHAPTER INDEX · IN-APP PDF READER
            </p>
            <h2>Open any chapter.<br /><em>Right inside Study Shelf.</em></h2>
          </div>
          <p className="section-aside">
            Every NCERT Class XI &amp; XII book, H.C. Verma, Black Book &amp; coaching module indexed chapter-by-chapter. Click any chapter to read its PDF inside the app.
          </p>
        </div>

        <div className="launcher-shell">
          <div className="launcher-controls">
            <div className="launcher-group-tabs" role="tablist" aria-label="Book Category">
              {LAUNCHER_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={group === g.id}
                  className={`launcher-group-btn ${group === g.id ? "is-active" : ""}`}
                  onClick={() => switchGroup(g.id)}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="launcher-search-wrap">
              <label className="sr-only" htmlFor="launcher-chapter-search">
                Search any chapter across all books
              </label>
              <input
                id="launcher-chapter-search"
                type="search"
                value={chapterQuery}
                onChange={(e) => setChapterQuery(e.target.value)}
                placeholder="Jump to any chapter across all books (e.g. Electrostatics, Integration, Thermodynamics)..."
              />
            </div>
          </div>

          {!chapterQuery.trim() && (
            <div className="launcher-book-strip" role="listbox" aria-label="Select book">
              {groupBooks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`launcher-book-chip ${activeBook?.id === b.id ? "is-active" : ""}`}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedBookId(b.id);
                  }}
                >
                  <span className="launcher-book-sub">{b.subject}</span>
                  <strong>{b.title.replace("NCERT ", "").replace(" — Class XI", "").replace(" — Class XII", "")}</strong>
                </button>
              ))}
            </div>
          )}

          <div className="launcher-active-header">
            <div>
              <span className="eyebrow">
                {chapterQuery.trim()
                  ? `SEARCH RESULTS FOR "${chapterQuery.toUpperCase()}"`
                  : `${activeBook?.publisher} · ${activeBook?.level}`}
              </span>
              <h3>{chapterQuery.trim() ? `${activeChapters.length} Matching Chapters` : activeBook?.title}</h3>
            </div>
            {!chapterQuery.trim() && activeBook && (
              <div className="launcher-header-actions">
                <button
                  type="button"
                  className="hero-cta launcher-open-all-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onQuickRead(activeBook, activeChapters[0]?.ch || null);
                  }}
                >
                  Open Book Reader ↗
                </button>
                {activeBookDownload && (
                  <a
                    href={activeBookDownload}
                    download={isSameOriginDownload(activeBookDownload) ? "" : undefined}
                    target={isSameOriginDownload(activeBookDownload) ? undefined : "_blank"}
                    rel={isSameOriginDownload(activeBookDownload) ? undefined : "noopener noreferrer"}
                    className="launcher-detail-link"
                    onClick={() => soundEngine.playClick()}
                  >
                    Download ↓
                  </a>
                )}
                <Link to={`/book/${activeBook.id}`} className="launcher-detail-link">
                  Full Book Page →
                </Link>
              </div>
            )}
          </div>

          <div className="launcher-chapters-grid">
            {activeChapters.length === 0 ? (
              <div className="launcher-empty">
                No chapters matched "{chapterQuery}". Try another keyword like "Optics", "Equilibrium", or "Matrices".
              </div>
            ) : (
              activeChapters.map(({ book, ch }, idx) => {
                const chDownload = getBookDownloadUrl(book, ch);
                const isRar = Boolean(chDownload && /\.rar(\b|&|$)/i.test(chDownload));
                const isPdfLink = Boolean(ch.pdfUrl || (chDownload && isSameOriginDownload(chDownload) && !isRar));
                return (
                  <div key={`${book.id}-${ch.number}-${ch.title}-${idx}`} className="launcher-chapter-row">
                    <button
                      type="button"
                      className="launcher-chapter-main"
                      onClick={() => {
                        soundEngine.playClick();
                        onQuickRead(book, ch);
                      }}
                    >
                      <span className="launcher-ch-num">{ch.number}</span>
                      <span className="launcher-ch-copy">
                        <strong>{ch.title}</strong>
                        <small>
                          {chapterQuery.trim() ? `${book.title} · ` : ""}
                          {ch.part || book.publisher}
                          {ch.inAppProxyUrl || ch.embedUrl ? " · Read In-App" : " · Direct Mirror"}
                        </small>
                      </span>
                      <span className="launcher-ch-go">Open →</span>
                    </button>
                    {chDownload && (
                      <a
                        href={chDownload}
                        download={isSameOriginDownload(chDownload) ? "" : undefined}
                        target={isSameOriginDownload(chDownload) ? undefined : "_blank"}
                        rel={isSameOriginDownload(chDownload) ? undefined : "noopener noreferrer"}
                        className="launcher-ch-dl"
                        title={`Download ${ch.title}`}
                        onClick={() => soundEngine.playClick()}
                      >
                        {isRar ? "RAR ↓" : isPdfLink ? "PDF ↓" : "GET ↓"}
                      </a>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {showArchiveHub && (
        <section className="home-archive-hub page-wrap" data-reveal>
          <div className="dashboard-section-heading">
            <div>
              <p className="eyebrow">
                DIRECT INTEGRATIONS · MAX 2 CLICKS TO PDF OR DRIVE
              </p>
              <h2>Direct portals.<br /><em>Zero hunting.</em></h2>
            </div>
            <p className="section-aside">
              Exact subpage &amp; Google Drive links into JEE Archive, NEET Archive, and Aarush Samal&apos;s trigo.dpsgv.
            </p>
          </div>

          <div className="archive-hub-grid">
            {DIRECT_ARCHIVE_SPOTS.map((spot) => (
              <article key={spot.title} className="archive-hub-card">
                <span className="archive-hub-tag">{spot.tag}</span>
                <h3>{spot.title}</h3>
                <p>{spot.desc}</p>
                <div className="archive-hub-actions">
                  {spot.internalTo ? (
                    <Link
                      to={spot.internalTo}
                      className="archive-btn-primary"
                      onClick={() => soundEngine.playClick()}
                    >
                      {spot.internalLabel}
                    </Link>
                  ) : null}
                  <a
                    href={spot.primaryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={spot.internalTo ? "archive-btn-secondary" : "archive-btn-primary"}
                    onClick={() => soundEngine.playClick()}
                  >
                    {spot.primaryLabel}
                  </a>
                  {spot.secondaryHref && (
                    <a
                      href={spot.secondaryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="archive-btn-secondary"
                      onClick={() => soundEngine.playClick()}
                    >
                      {spot.secondaryLabel}
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
