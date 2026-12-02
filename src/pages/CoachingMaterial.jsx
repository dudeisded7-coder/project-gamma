import React, { useMemo, useState } from "react";
import { Card } from "../components/ui.jsx";
import { ResourceSubNav } from "../components/ResourceSubNav.jsx";
import { openBooks } from "../books.js";
import { getBookDownloadUrl, isSameOriginDownload } from "../data/bookIndexes.js";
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

export function CoachingMaterial({ onQuickRead }) {
  const [providerFilter, setProviderFilter] = useState("all");
  const [examFilter, setExamFilter] = useState("all");
  const [search, setSearch] = useState("");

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

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coachingItems.filter((book) => {
      const matchProvider =
        providerFilter === "all" ||
        book.publisher.toLowerCase().includes(providerFilter) ||
        book.title.toLowerCase().includes(providerFilter) ||
        (providerFilter === "vmc" && /vidyamandir|vmc/i.test(`${book.title} ${book.publisher}`));

      const matchExam =
        examFilter === "all" ||
        (book.examFocus || []).some((e) => e.toLowerCase().includes(examFilter));

      const matchSearch =
        !q ||
        [book.title, book.publisher, book.subject, book.description]
          .join(" ")
          .toLowerCase()
          .includes(q);

      return matchProvider && matchExam && matchSearch;
    });
  }, [providerFilter, examFilter, search, coachingItems]);

  return (
    <section className="page-wrap coaching-material" data-reveal>
      <div className="section-inner">
        <ResourceSubNav />
        <div className="dashboard-section-heading">
          <div>
            <p className="eyebrow">COACHING REPOSITORIES · ALLEN, RESONANCE, PW, FIITJEE, AAKASH &amp; VMC</p>
            <h1>Premier coaching<br /><em>classroom modules.</em></h1>
            <p>
              Classroom study material, Daily Practice Problems (DPPs), Rank Booster sheets, and Grand Masters Packages from India's premier entrance institutes.
            </p>
          </div>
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
          <div className="resource-filter-row">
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

            <span className="resource-filter-sep" aria-hidden="true">/</span>

            <span className="resource-filter-label">TARGET</span>
            {["all", "jee", "neet"].map((ex) => (
              <button
                key={ex}
                type="button"
                className={`resource-chip ${examFilter === ex ? "is-active" : ""}`}
                onClick={() => { soundEngine.playClick(); setExamFilter(ex); }}
                style={{ textTransform: "uppercase" }}
              >
                {ex === "all" ? "All Exams" : ex}
              </button>
            ))}

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search module name or topic..."
              className="resource-search-input"
            />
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
              <p>Try switching to "All Institutes" or clearing the search query.</p>
            </div>
          ) : (
            items.map((book) => {
              const dlUrl = getBookDownloadUrl(book);
              const isRar = Boolean(dlUrl && /\.rar(\b|&|$)/i.test(dlUrl));
              return (
                <Card key={book.id} className="resource-card">
                  <div>
                    <div className="resource-kicker-line">
                      <span>{book.publisher}</span>
                      {book.examFocus?.length ? <span>· {book.examFocus.join(" / ")}</span> : null}
                    </div>

                    <h3 className="resource-card-title">{book.title}</h3>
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
                          Read / Index
                        </button>
                      )}
                      {dlUrl && (
                        <a
                          href={dlUrl}
                          download={isSameOriginDownload(dlUrl) ? "" : undefined}
                          target={isSameOriginDownload(dlUrl) ? undefined : "_blank"}
                          rel={isSameOriginDownload(dlUrl) ? undefined : "noopener noreferrer"}
                          className="resource-dl-btn"
                          onClick={() => soundEngine.playClick()}
                        >
                          {isRar ? "RAR ↓" : "Download ↓"}
                        </a>
                      )}
                      <a
                        href={book.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="resource-open-link"
                        onClick={() => soundEngine.playClick()}
                      >
                        Open ↗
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
