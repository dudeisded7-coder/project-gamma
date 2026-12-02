import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui.jsx";
import { ResourceSubNav } from "../components/ResourceSubNav.jsx";
import { openBooks } from "../books.js";
import { getBookDownloadUrl, getBookIndex, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

const TESTS = [
  { id: "all", label: "All Tests" },
  { id: "jeemain", label: "JEE Main Mocks" },
  { id: "jeeadvanced", label: "JEE Advanced AITS" },
  { id: "neet", label: "NEET AIATS" },
  { id: "cbt", label: "NTA CBT Simulators" },
];

export function TestSeries({ onQuickRead }) {
  const [testFilter, setTestFilter] = useState("all");
  const [search, setSearch] = useState("");

  const testResources = useMemo(() => {
    return openBooks.filter((b) => {
      return (
        b.resourceKind === "test" ||
        /mock|test series|cbt|aits|aiats|practice test|score test/i.test(
          `${b.title} ${b.description}`,
        )
      );
    });
  }, []);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testResources.filter((book) => {
      const text = `${book.title} ${book.description}`.toLowerCase();
      let matchTest = true;
      if (testFilter === "jeemain") {
        matchTest =
          (book.examFocus || []).some((e) => e.toLowerCase().includes("main") || e.toLowerCase() === "jee") ||
          /jee main/i.test(text);
      } else if (testFilter === "jeeadvanced") {
        matchTest =
          (book.examFocus || []).some((e) => e.toLowerCase().includes("advanced") || e.toLowerCase() === "jee") ||
          /jee adv|aits|score/i.test(text);
      } else if (testFilter === "neet") {
        matchTest =
          (book.examFocus || []).some((e) => e.toLowerCase().includes("neet")) ||
          /neet|aiats/i.test(text);
      } else if (testFilter === "cbt") {
        matchTest = /cbt|simulator|nta|quiz|online|mathongo/i.test(text);
      }

      const matchSearch =
        !q ||
        [book.title, book.publisher, book.subject, book.description]
          .join(" ")
          .toLowerCase()
          .includes(q);

      return matchTest && matchSearch;
    });
  }, [testFilter, search, testResources]);

  const hasActiveFilters = testFilter !== "all" || search.trim() !== "";

  function clearFilters() {
    soundEngine.playClick();
    setTestFilter("all");
    setSearch("");
  }

  return (
    <section className="page-wrap test-series">
      <div className="section-inner">
        <ResourceSubNav />
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">EXAM PRACTICE · CBT SIMULATORS &amp; ALL-INDIA MOCKS</p>
            <h1>Full-length mock tests<br /><em>that predict your rank.</em></h1>
            <p>
              Authentic computer-based test (CBT) simulators, ALLEN Leader test papers, Narayana &amp; Sri Chaitanya grand tests, Resonance AITS, and PW Rankers papers.
            </p>
          </div>
          <Link to="/drill" className="hero-cta" onClick={() => soundEngine.playClick()}>
            Launch In-App CBT Drill →
          </Link>
        </div>

        <div className="archive-quick-strip">
          <Link to="/drill" className="archive-strip-link" onClick={() => soundEngine.playClick()}>
            <span>IN-APP CBT ENGINE</span><strong>Start Timed NTA Drill (+4/-1) →</strong>
          </Link>
          <a href="https://drive.google.com/drive/folders/1SUir2hhGur6GuNLg0nTjWLzYQMKiUFcs?usp=sharing" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>MathonGo JEE Tests ↗</strong>
          </a>
          <a href="https://jeearchive.in/testseries/allen-test-series" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>ALLEN JEE Tests ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1iLxvNB-g0-wv0EtpvDO4SElRiK0WL_Bh?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>PW NEET Test Series ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1AhtqEsljlaJoht7XpppDsAo-vQgEO14m?usp=sharing" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>Aakash AIATS Drive ↗</strong>
          </a>
        </div>

        <div className="resource-filter-panel">
          <div className="resource-filter-row">
            <span className="resource-filter-label">EXAM FORMAT</span>
            {TESTS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`resource-chip ${testFilter === t.id ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setTestFilter(t.id); }}
              >
                {t.label}
              </button>
            ))}

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search test series, institute..."
              className="resource-search-input"
              aria-label="Search test series"
            />

            {hasActiveFilters && (
              <button type="button" className="resource-chip" onClick={clearFilters}>
                Clear filters ✕
              </button>
            )}
          </div>
        </div>

        <div className="resource-counter-bar">
          <span className="eyebrow">{items.length} TEST SERIES &amp; PRACTICE SUITES</span>
          <Link to="/drill" className="launcher-detail-link" onClick={() => soundEngine.playClick()}>
            Open Timed NTA Simulator →
          </Link>
        </div>

        <div className="resource-grid">
          {items.length === 0 ? (
            <div className="ui-empty-state resource-empty-span">
              <span aria-hidden="true">✳</span>
              <h2>No mock tests match your filter.</h2>
              <p>Choose another exam format or reset the search filter.</p>
              <button type="button" className="load-more-button" onClick={clearFilters}>
                Clear all filters
              </button>
            </div>
          ) : (
            items.map((book) => {
              const chapters = getBookIndex(book);
              const dlUrl = getBookDownloadUrl(book, chapters[0] || null);
              const sameOrigin = isSameOriginDownload(dlUrl);
              const isRar = Boolean(dlUrl && /\.rar(\b|&|$)/i.test(dlUrl));
              return (
                <Card key={book.id} className="resource-card">
                  <div>
                    <div className="resource-kicker-line">
                      <span>CBT MOCK TEST</span>
                      {book.examFocus?.length ? <span>· {book.examFocus.join(" / ")}</span> : null}
                      <span className="resource-pub-right">{book.publisher}</span>
                    </div>

                    <h3 className="resource-card-title">
                      <Link to={`/book/${book.id}`} onClick={() => soundEngine.playClick()}>
                        {book.title}
                      </Link>
                    </h3>
                    <p className="resource-card-desc">{book.description}</p>
                  </div>

                  <div className="resource-card-footer">
                    <span className="resource-card-meta">
                      {book.subject} · {book.level}
                    </span>
                    <div className="resource-card-actions">
                      {onQuickRead && (
                        <button
                          type="button"
                          onClick={() => { soundEngine.playClick(); onQuickRead(book); }}
                          className="quick-preview-btn is-primary"
                        >
                          Read / Index ({chapters.length})
                        </button>
                      )}
                      {dlUrl && (
                        <a
                          href={dlUrl}
                          download={sameOrigin ? "" : undefined}
                          target={sameOrigin ? undefined : "_blank"}
                          rel={sameOrigin ? undefined : "noopener noreferrer"}
                          className="resource-dl-btn"
                          onClick={() => soundEngine.playClick()}
                        >
                          {isRar ? "RAR ↓" : "Download ↓"}
                        </a>
                      )}
                      <a
                        href={book.directDriveUrl || book.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="resource-open-link"
                        onClick={() => soundEngine.playClick()}
                      >
                        {book.directDriveUrl ? "Drive ↗" : book.source ? `${book.source} ↗` : "Open ↗"}
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
