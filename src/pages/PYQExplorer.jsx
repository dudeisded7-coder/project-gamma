import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, EmptyState } from "../components/ui.jsx";
import { ResourceSubNav } from "../components/ResourceSubNav.jsx";
import { openBooks } from "../books.js";
import { getBookDownloadUrl, getBookIndex, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

const examOptions = [
  { value: "all", label: "All Exams" },
  { value: "jee", label: "JEE Main & Advanced" },
  { value: "neet", label: "NEET UG" },
];

function isPreviousYearResource(book) {
  return (
    book.resourceKind === "pyq" ||
    /pyq|previous years?|past papers?|solved papers?|chapter-wise solved/i.test(
      `${book.title} ${book.description}`,
    )
  );
}

export function PYQExplorer({ onQuickRead }) {
  const [examFilter, setExamFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [search, setSearch] = useState("");

  const pyqBooks = useMemo(() => {
    return openBooks.filter(isPreviousYearResource);
  }, []);

  const subjects = useMemo(() => {
    const map = new Map();
    for (const b of pyqBooks) {
      for (const s of b.subjects || [b.subject]) {
        if (!s) continue;
        const key = s.trim().toLowerCase();
        if (!map.has(key)) map.set(key, s.trim());
      }
    }
    return [...map.values()].sort((a, b) => a.localeCompare(b));
  }, [pyqBooks]);

  const items = useMemo(() => {
    const query = search.trim().toLowerCase();
    return pyqBooks
      .filter((book) => {
        const bookSubjects = (book.subjects || [book.subject]).map((s) => s.toLowerCase());
        const matchSubject =
          subjectFilter === "all" || bookSubjects.includes(subjectFilter.toLowerCase());

        const matchExam =
          examFilter === "all" ||
          (book.examFocus || []).some((e) => e.toLowerCase().includes(examFilter));

        const matchQuery =
          !query ||
          [book.title, book.author, book.subject, book.publisher, book.description]
            .join(" ")
            .toLowerCase()
            .includes(query);

        return matchSubject && matchExam && matchQuery;
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [examFilter, search, subjectFilter, pyqBooks]);

  const hasActiveFilters = examFilter !== "all" || subjectFilter !== "all" || search.trim() !== "";

  function clearFilters() {
    soundEngine.playClick();
    setExamFilter("all");
    setSubjectFilter("all");
    setSearch("");
  }

  return (
    <section className="page-wrap pyq-explorer">
      <div className="section-inner">
        <ResourceSubNav />
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">PREVIOUS YEARS&apos; QUESTIONS · 1978–2026 · {pyqBooks.length} COMPILATIONS</p>
            <h1>Learn from the<br /><em>questions before.</em></h1>
            <p>
              47 years of IIT-JEE Advanced papers, 24 years of JEE Main shifts, and 37 years of NEET/AIPMT questions organised chapter-wise with official NTA &amp; IIT answer keys.
            </p>
          </div>
          <Link to="/drill" className="hero-cta" onClick={() => soundEngine.playClick()}>
            Practice Timed CBT Drill →
          </Link>
        </div>

        <div className="archive-quick-strip">
          <a href="https://jeearchive.in/pyq/jee-mains-chapterwise-pyq" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>JEE Main Chapterwise PYQs ↗</strong>
          </a>
          <a href="https://jeearchive.in/pyq/jee-advanced-pyq" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>JEE Advanced PYQs ↗</strong>
          </a>
          <a href="https://jeearchive.in/pyq/mathongo-pyq-book" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>MATHONGO</span><strong>Top Chapterwise PYQ Book ↗</strong>
          </a>
          <a href="https://neetarchive.in/pyq" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>NEET ARCHIVE</span><strong>37 Years NEET/AIPMT PYQs ↗</strong>
          </a>
        </div>

        <div className="resource-filter-panel">
          <div className="resource-filter-row">
            <label className="resource-select-wrap">
              <span className="resource-filter-label">EXAM</span>
              <select
                value={examFilter}
                onChange={(e) => { soundEngine.playClick(); setExamFilter(e.target.value); }}
                className="resource-select"
              >
                {examOptions.map((exam) => (
                  <option key={exam.value} value={exam.value}>{exam.label}</option>
                ))}
              </select>
            </label>

            <label className="resource-select-wrap">
              <span className="resource-filter-label">SUBJECT</span>
              <select
                value={subjectFilter}
                onChange={(e) => { soundEngine.playClick(); setSubjectFilter(e.target.value); }}
                className="resource-select"
              >
                <option value="all">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub} value={sub.toLowerCase()}>{sub}</option>
                ))}
              </select>
            </label>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search year, chapter, topic..."
              className="resource-search-input"
              aria-label="Search past papers"
            />

            {hasActiveFilters && (
              <button type="button" className="resource-chip" onClick={clearFilters}>
                Clear filters ✕
              </button>
            )}
          </div>
        </div>

        <div className="resource-counter-bar">
          <span className="eyebrow">{items.length} PAST-PAPER RESOURCES</span>
          <Link to="/tests" className="launcher-detail-link" onClick={() => soundEngine.playClick()}>
            Open Mock Test Series →
          </Link>
        </div>

        {items.length === 0 ? (
          <EmptyState title="No past-paper resources found">
            Try choosing another exam or subject, or clearing your search.
            <div style={{ marginTop: "14px" }}>
              <button type="button" className="load-more-button" style={{ margin: 0 }} onClick={clearFilters}>
                Clear all filters
              </button>
            </div>
          </EmptyState>
        ) : (
          <div className="resource-grid">
            {items.map((book) => {
              const chapters = getBookIndex(book);
              const dlUrl = getBookDownloadUrl(book, chapters[0] || null);
              const sameOrigin = isSameOriginDownload(dlUrl);
              const isRar = Boolean(dlUrl && /\.rar(\b|&|$)/i.test(dlUrl));
              return (
                <Card key={book.id} className="resource-card">
                  <div>
                    <div className="resource-kicker-line">
                      <span>SOLVED PAPERS</span>
                      {book.examFocus?.length ? <span>· {book.examFocus.join(" / ")}</span> : null}
                      <span className="resource-pub-right">{book.publisher}</span>
                    </div>

                    <h2 className="resource-card-title">
                      <Link to={`/book/${book.id}`} onClick={() => soundEngine.playClick()}>
                        {book.title}
                      </Link>
                    </h2>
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
                        {book.directDriveUrl ? "Drive ↗" : "Open ↗"}
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
