import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui.jsx";
import { ResourceSubNav } from "../components/ResourceSubNav.jsx";
import { openBooks } from "../books.js";
import { getBookDownloadUrl, getBookIndex, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

const PROVIDERS = [
  { id: "all", label: "All Institutes" },
  { id: "allen", label: "ALLEN Kota" },
  { id: "resonance", label: "Resonance" },
  { id: "pw", label: "Physics Wallah" },
  { id: "fiitjee", label: "FIITJEE" },
  { id: "aakash", label: "Aakash" },
  { id: "vmc", label: "VMC / Vidyamandir" },
  { id: "bansal", label: "Bansal" },
];

const SUBJECTS = [
  { id: "all", label: "All Subjects" },
  { id: "physics", label: "Physics" },
  { id: "chemistry", label: "Chemistry" },
  { id: "mathematics", label: "Mathematics" },
  { id: "biology", label: "Biology" },
];

export function CoachingMaterial({ onQuickRead }) {
  const [providerFilter, setProviderFilter] = useState("all");
  const [examFilter, setExamFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);

  const coachingItems = useMemo(() => {
    return openBooks.filter((b) => {
      return (
        b.resourceKind === "coaching" ||
        /allen|aakash|resonance|pw|physics wallah|fiitjee|motion|bansal|vmc|vidyamandir|competishun|narayana|chaitanya|dlp|gmp|module|study material/i.test(
          `${b.title} ${b.publisher} ${b.description}`,
        )
      );
    });
  }, []);

  useEffect(() => {
    setVisibleCount(24);
  }, [providerFilter, examFilter, subjectFilter, search]);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coachingItems.filter((book) => {
      const text = `${book.title} ${book.publisher} ${book.description}`.toLowerCase();
      const matchProvider =
        providerFilter === "all" ||
        book.publisher.toLowerCase().includes(providerFilter) ||
        book.title.toLowerCase().includes(providerFilter) ||
        (providerFilter === "pw" && /physics wallah|\bpw\b/i.test(text)) ||
        (providerFilter === "vmc" && /vidyamandir|\bvmc\b/i.test(text));

      const matchExam =
        examFilter === "all" ||
        (book.examFocus || []).some((e) => e.toLowerCase().includes(examFilter));

      const matchSubject =
        subjectFilter === "all" ||
        book.subject.toLowerCase() === subjectFilter.toLowerCase() ||
        (book.subjects || []).some((s) => s.toLowerCase() === subjectFilter.toLowerCase());

      const matchSearch =
        !q ||
        [book.title, book.publisher, book.subject, book.description]
          .join(" ")
          .toLowerCase()
          .includes(q);

      return matchProvider && matchExam && matchSubject && matchSearch;
    });
  }, [providerFilter, examFilter, subjectFilter, search, coachingItems]);

  const hasActiveFilters =
    providerFilter !== "all" || examFilter !== "all" || subjectFilter !== "all" || search.trim() !== "";
  const displayedItems = items.slice(0, visibleCount);

  function clearFilters() {
    soundEngine.playClick();
    setProviderFilter("all");
    setExamFilter("all");
    setSubjectFilter("all");
    setSearch("");
  }

  return (
    <section className="page-wrap coaching-material">
      <div className="section-inner">
        <ResourceSubNav />
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">COACHING REPOSITORIES · ALLEN, RESONANCE, PW, FIITJEE, AAKASH &amp; VMC</p>
            <h1>Premier coaching<br /><em>classroom modules.</em></h1>
            <p>
              Classroom study material, Daily Practice Problems (DPPs), Rank Booster sheets, and Grand Masters Packages from India&apos;s premier entrance institutes.
            </p>
          </div>
          <Link to="/notes" className="hero-cta" onClick={() => soundEngine.playClick()}>
            Browse Revision Notes →
          </Link>
        </div>

        <div className="archive-quick-strip">
          <a href="https://jeearchive.in/material/pw-material" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>PW Modules Page ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1fQrQP3UP6dfZL1xqaBQvIo1g2TgNyiJ-?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>PW JEE Bundle ↗</strong>
          </a>
          <a href="https://jeearchive.in/material/allen-material" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>JEE ARCHIVE</span><strong>ALLEN JEE Modules ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1YG4TzRkp2BZrUMu6VmB5qAHoImkrHKlV?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>NEET DRIVE</span><strong>ALLEN NEET Modules ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1nOTrCt86deQXleudP2_3uzUYlBoRlYy6?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>Resonance DLP ↗</strong>
          </a>
          <a href="https://drive.google.com/drive/folders/1kKxRVeBbbDaLre79u4EfkL9VbKa6SAUV?usp=drive_link" target="_blank" rel="noopener noreferrer" className="archive-strip-link">
            <span>DIRECT DRIVE</span><strong>FIITJEE GMP ↗</strong>
          </a>
        </div>

        <div className="resource-filter-panel">
          <div className="resource-filter-row" style={{ marginBottom: "10px" }}>
            <span className="resource-filter-label">INSTITUTE</span>
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`resource-chip ${providerFilter === p.id ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setProviderFilter(p.id); }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="resource-filter-row">
            <span className="resource-filter-label">TARGET</span>
            {[
              { id: "all", label: "All Exams" },
              { id: "jee", label: "JEE" },
              { id: "neet", label: "NEET" },
            ].map((ex) => (
              <button
                key={ex.id}
                type="button"
                className={`resource-chip ${examFilter === ex.id ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setExamFilter(ex.id); }}
              >
                {ex.label}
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

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search module name or topic..."
              className="resource-search-input"
              aria-label="Search coaching modules"
            />

            {hasActiveFilters && (
              <button type="button" className="resource-chip" onClick={clearFilters}>
                Clear filters ✕
              </button>
            )}
          </div>
        </div>

        <div className="resource-counter-bar">
          <span className="eyebrow">{items.length} MODULE SETS AVAILABLE</span>
          <span className="resource-counter-meta">
            Indexed from JEE Archive, NEET Archive &amp; GitHub Vault
          </span>
        </div>

        <div className="resource-grid">
          {items.length === 0 ? (
            <div className="ui-empty-state resource-empty-span">
              <span aria-hidden="true">✳</span>
              <h2>No coaching modules match your filter.</h2>
              <p>Try switching to &quot;All Institutes&quot; or clearing your filters.</p>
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
                      <span>{book.publisher}</span>
                      {book.examFocus?.length ? <span>· {book.examFocus.join(" / ")}</span> : null}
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
              Show more modules · {items.length - displayedItems.length} remaining ↘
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
