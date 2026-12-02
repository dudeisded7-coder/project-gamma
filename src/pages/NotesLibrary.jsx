import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui.jsx";
import { ResourceSubNav } from "../components/ResourceSubNav.jsx";
import { openBooks } from "../books.js";
import { getBookDownloadUrl, getBookIndex, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

const EXAMS = [
  { id: "all", label: "All Exams" },
  { id: "jee", label: "JEE Main & Adv" },
  { id: "neet", label: "NEET" },
];

const SUBJECTS = [
  { id: "all", label: "All Subjects" },
  { id: "physics", label: "Physics" },
  { id: "chemistry", label: "Chemistry" },
  { id: "mathematics", label: "Mathematics" },
  { id: "biology", label: "Biology" },
];

export function NotesLibrary({ onQuickRead }) {
  const [examFilter, setExamFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [kindFilter, setKindFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);

  const notesBooks = useMemo(() => {
    return openBooks.filter(
      (b) =>
        b.resourceKind === "notes" ||
        b.resourceKind === "short-notes" ||
        /note|formula|handbook|mindmap|cheat sheet|revision/i.test(`${b.title} ${b.description}`),
    );
  }, []);

  useEffect(() => {
    setVisibleCount(24);
  }, [examFilter, subjectFilter, kindFilter, search]);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notesBooks.filter((b) => {
      const matchExam =
        examFilter === "all" ||
        (b.examFocus || []).some((e) => e.toLowerCase().includes(examFilter));

      const matchSubject =
        subjectFilter === "all" ||
        b.subject.toLowerCase() === subjectFilter.toLowerCase() ||
        (b.subjects || []).some((s) => s.toLowerCase() === subjectFilter.toLowerCase());

      const matchKind =
        kindFilter === "all" ||
        (kindFilter === "short-notes"
          ? b.resourceKind === "short-notes" || /formula|cheat sheet/i.test(b.title)
          : b.resourceKind === "notes" || /handwritten|lecture/i.test(b.title));

      const matchSearch =
        !q ||
        [b.title, b.author, b.publisher, b.subject, b.description]
          .join(" ")
          .toLowerCase()
          .includes(q);

      return matchExam && matchSubject && matchKind && matchSearch;
    });
  }, [examFilter, subjectFilter, kindFilter, search, notesBooks]);

  const hasActiveFilters = examFilter !== "all" || subjectFilter !== "all" || kindFilter !== "all" || search.trim() !== "";
  const displayedItems = items.slice(0, visibleCount);

  function clearFilters() {
    soundEngine.playClick();
    setExamFilter("all");
    setSubjectFilter("all");
    setKindFilter("all");
    setSearch("");
  }

  const jeeCount = notesBooks.filter((b) => (b.examFocus || []).some((e) => e.includes("JEE"))).length;
  const neetCount = notesBooks.filter((b) => (b.examFocus || []).some((e) => e.includes("NEET"))).length;
  const formulaCount = notesBooks.filter((b) => b.resourceKind === "short-notes" || /formula/i.test(b.title)).length;

  return (
    <section className="page-wrap notes-library">
      <div className="section-inner">
        <ResourceSubNav />
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">NOTES LIBRARY · JEE ARCHIVE &amp; NEET ARCHIVE · {notesBooks.length} VOLUMES</p>
            <h1>Revision at your<br /><em>fingertips.</em></h1>
            <p>
              Handcrafted short notes, Kota topper revision charts, high-yield formula sheets, and chapter mind maps for JEE Main, JEE Advanced, and NEET.
            </p>
          </div>
          <Link to="/coaching" className="hero-cta" onClick={() => soundEngine.playClick()}>
            Browse Coaching Modules →
          </Link>
        </div>

        <div className="archive-quick-strip">
          <a href="https://jeearchive.in/shortnotes" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>Short Notes Hub ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1XvJ32v753lN4KY9VPK_F9SKrJxjxpLc5?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>GOOGLE DRIVE</span><strong>JEE Short Notes Folder ↗</strong>
          </a>
          <a href="https://jeearchive.in/physics/skc-sir-pw" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>PW PHYSICS</span><strong>SKC Sir Handwritten Notes ↗</strong>
          </a>
          <a href="https://neetarchive.in/notes/biology/biology-notes" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>NEET ARCHIVE</span><strong>Biology Line-by-Line Notes ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1JlmbGcp0rp0FTk5ayQAxciGdAzzZwvlV?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>GOOGLE DRIVE</span><strong>NEET PCB Short Notes ↗</strong>
          </a>
        </div>

        <div className="resource-filter-panel">
          <div className="resource-filter-row">
            <span className="resource-filter-label">EXAM</span>
            {EXAMS.map((exam) => (
              <button
                key={exam.id}
                type="button"
                className={`resource-chip ${examFilter === exam.id ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setExamFilter(exam.id); }}
              >
                {exam.label}
              </button>
            ))}

            <span className="resource-filter-sep" aria-hidden="true">/</span>

            <span className="resource-filter-label">SUBJECT</span>
            {SUBJECTS.map((sub) => (
              <button
                key={sub.id}
                type="button"
                className={`resource-chip ${subjectFilter === sub.id ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setSubjectFilter(sub.id); }}
              >
                {sub.label}
              </button>
            ))}

            <span className="resource-filter-sep" aria-hidden="true">/</span>

            <button
              type="button"
              className={`resource-chip ${kindFilter === "short-notes" ? "is-active" : ""}`}
              onClick={() => {
                soundEngine.playClick();
                setKindFilter((k) => (k === "short-notes" ? "all" : "short-notes"));
              }}
            >
              Formula Sheets Only
            </button>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search formula, author, topic..."
              className="resource-search-input"
              aria-label="Search notes and formula sheets"
            />

            {hasActiveFilters && (
              <button type="button" className="resource-chip" onClick={clearFilters}>
                Clear filters ✕
              </button>
            )}
          </div>
        </div>

        <div className="resource-stats-row">
          <div className="resource-stat-box">
            <span className="eyebrow">RESOURCES FOUND</span>
            <strong>{items.length}</strong>
          </div>
          <div className="resource-stat-box">
            <span className="eyebrow">JEE REVISION NOTES</span>
            <strong>{jeeCount}</strong>
          </div>
          <div className="resource-stat-box">
            <span className="eyebrow">NEET REVISION NOTES</span>
            <strong>{neetCount}</strong>
          </div>
          <div className="resource-stat-box">
            <span className="eyebrow">FORMULA SHEETS</span>
            <strong>{formulaCount}</strong>
          </div>
        </div>

        <div className="resource-grid">
          {items.length === 0 ? (
            <div className="ui-empty-state resource-empty-span">
              <span aria-hidden="true">✳</span>
              <h2>No revision notes match your filters.</h2>
              <p>Try switching exams, subjects, or clearing your search query.</p>
              <button type="button" className="load-more-button" onClick={clearFilters}>
                Clear all filters
              </button>
            </div>
          ) : (
            displayedItems.map((book) => {
              const chapters = getBookIndex(book);
              const dlUrl = getBookDownloadUrl(book, chapters[0] || null);
              const sameOrigin = isSameOriginDownload(dlUrl);
              const isRar = Boolean(dlUrl && /\.rar(\b|&|$)/i.test(dlUrl));
              return (
                <Card key={book.id} className="resource-card">
                  <div>
                    <div className="resource-kicker-line">
                      <span>{book.resourceKind === "short-notes" ? "FORMULA SHEET" : "REVISION NOTES"}</span>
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
                        {book.directDriveUrl ? "Drive ↗" : "Open ↗"}
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {items.length > displayedItems.length && (
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap", marginTop: "1.75rem" }}>
            <button
              type="button"
              className="load-more-button"
              style={{ margin: 0 }}
              onClick={() => { soundEngine.playClick(); setVisibleCount((c) => c + 24); }}
            >
              Show more notes · {items.length - displayedItems.length} remaining ↘
            </button>
            <button
              type="button"
              className="load-more-button"
              style={{ margin: 0 }}
              onClick={() => { soundEngine.playClick(); setVisibleCount(items.length); }}
            >
              Show all {items.length}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
