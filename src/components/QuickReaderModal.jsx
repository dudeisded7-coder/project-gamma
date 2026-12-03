import React, { useEffect, useMemo, useState } from "react";
import { getBookIndex, getBookDownloadUrl, isSameOriginDownload } from "../data/bookIndexes.js";
import { soundEngine } from "../utils/audio.js";

export function QuickReaderModal({
  book,
  initialChapter = null,
  isOpen,
  onClose,
  isSaved,
  onToggleSaved,
}) {
  const [chapterQuery, setChapterQuery] = useState("");
  const [selectedChapterIdx, setSelectedChapterIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [frameError, setFrameError] = useState(false);

  const chapters = useMemo(() => (book ? getBookIndex(book) : []), [book]);

  useEffect(() => {
    if (!isOpen || !book) return;
    setChapterQuery("");
    setFrameLoaded(false);
    setFrameError(false);
    if (initialChapter) {
      const foundIdx = chapters.findIndex(
        (c) =>
          (initialChapter.code && c.code === initialChapter.code) ||
          (initialChapter.number && c.number === initialChapter.number && c.title === initialChapter.title) ||
          c.title === initialChapter.title,
      );
      setSelectedChapterIdx(foundIdx >= 0 ? foundIdx : 0);
    } else {
      setSelectedChapterIdx(0);
    }
  }, [isOpen, book, initialChapter, chapters]);

  const activeChapter = chapters[selectedChapterIdx] || chapters[0] || null;
  const activeEmbedUrl = activeChapter
    ? activeChapter.inAppProxyUrl || activeChapter.embedUrl || null
    : null;

  useEffect(() => {
    if (!isOpen || !activeEmbedUrl || frameLoaded || frameError) return undefined;
    const timeout = window.setTimeout(() => setFrameError(true), 12000);
    return () => window.clearTimeout(timeout);
  }, [isOpen, activeEmbedUrl, frameLoaded, frameError]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const filteredChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    if (!q) return chapters.map((ch, idx) => ({ ch, idx }));
    return chapters
      .map((ch, idx) => ({ ch, idx }))
      .filter(({ ch }) =>
        `${ch.number} ${ch.title} ${ch.part || ""} ${ch.note || ""}`.toLowerCase().includes(q),
      );
  }, [chapters, chapterQuery]);

  if (!isOpen || !book) return null;

  const sourceUrl = book.publicPath ? `${import.meta.env.BASE_URL}${book.publicPath}` : book.href;
  const activeDownloadUrl = getBookDownloadUrl(book, activeChapter);
  const bookDownloadUrl = getBookDownloadUrl(book, chapters[0] || null);
  const isRarFile = Boolean(activeDownloadUrl && /\.rar(\b|&|$)/i.test(activeDownloadUrl));

  const handleSelectChapter = (idx) => {
    soundEngine.playClick();
    setFrameLoaded(false);
    setFrameError(false);
    setSelectedChapterIdx(idx);
  };

  const handleBookmark = () => {
    soundEngine.playClick();
    onToggleSaved(book);
  };

  return (
    <div
      className="quick-reader-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`quick-reader-modal quick-reader-enhanced ${isFullscreen ? "is-fullscreen" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-book-title"
      >
        {/* Header Bar */}
        <div className="reader-modal-header">
          <div className="reader-header-badges">
            <span className="reader-kicker-mono">
              {book.resourceKind ? book.resourceKind.toUpperCase() : book.type === "official" ? "OFFICIAL NCERT" : "BOOK INDEX"}
              {book.examFocus?.length ? ` · ${book.examFocus.join(" / ")}` : ""}
              {` · ${book.publisher}`}
            </span>
            <span className="reader-ch-counter">
              · {chapters.length} {chapters.length === 1 ? "Section" : "Chapters Indexed"}
            </span>
          </div>

          <div className="reader-header-controls">
            <button
              type="button"
              className="reader-util-btn"
              onClick={() => { soundEngine.playClick(); setIsFullscreen((f) => !f); }}
              title={isFullscreen ? "Exit expanded reader" : "Expand reader"}
            >
              {isFullscreen ? "⤡ Compact" : "⤢ Expand"}
            </button>
            <button
              type="button"
              className={`bookmark-button reader-save-pill ${isSaved ? "is-saved" : ""}`}
              onClick={handleBookmark}
              aria-pressed={isSaved}
            >
              {isSaved ? "Saved ✳" : "Save ＋"}
            </button>
            <button
              type="button"
              className="reader-close-btn"
              onClick={onClose}
              aria-label="Close reader"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Two-pane Book Index + Live In-App PDF/Resource Reader */}
        <div className="reader-workspace-grid">
          {/* Left Pane: Book Info & Searchable Chapter Index */}
          <aside className="reader-index-sidebar">
            <div className="reader-book-summary">
              <p className="eyebrow" style={{ marginBottom: "4px" }}>
                {book.subject.toUpperCase()} · {book.level}
              </p>
              <h2 id="reader-book-title" className="reader-title-compact">
                {book.title}
              </h2>
              <p className="reader-author-compact">By {book.author}</p>
            </div>

            <div className="reader-index-search-wrap">
              <label className="sr-only" htmlFor="reader-chapter-search">Filter chapters</label>
              <input
                id="reader-chapter-search"
                type="search"
                value={chapterQuery}
                onChange={(e) => setChapterQuery(e.target.value)}
                placeholder={`Filter ${chapters.length} chapters...`}
                className="reader-index-search"
              />
            </div>

            <div className="reader-chapter-list" role="list">
              {filteredChapters.length === 0 ? (
                <p className="reader-empty-chapters">No chapters match "{chapterQuery}".</p>
              ) : (
                filteredChapters.map(({ ch, idx }) => {
                  const isActive = idx === selectedChapterIdx;
                  const canEmbed = Boolean(ch.inAppProxyUrl || ch.embedUrl);
                  return (
                    <button
                      key={`${ch.number}-${ch.title}-${idx}`}
                      type="button"
                      className={`reader-chapter-item ${isActive ? "is-active" : ""}`}
                      onClick={() => handleSelectChapter(idx)}
                    >
                      <span className="reader-ch-num">{ch.number}</span>
                      <span className="reader-ch-body">
                        <strong>{ch.title}</strong>
                        <small>
                          {ch.part || book.publisher}
                          {canEmbed ? " · In-App PDF" : " · Direct Link"}
                        </small>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="reader-sidebar-footer">
              {bookDownloadUrl && (
                <a
                  href={bookDownloadUrl}
                  download={isSameOriginDownload(bookDownloadUrl) ? "" : undefined}
                  target={isSameOriginDownload(bookDownloadUrl) ? undefined : "_blank"}
                  rel={isSameOriginDownload(bookDownloadUrl) ? undefined : "noopener noreferrer"}
                  className="reader-footer-link is-primary"
                  onClick={() => soundEngine.playClick()}
                >
                  Download Book ↓
                </a>
              )}
              {book.directDriveUrl && (
                <a
                  href={book.directDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="reader-footer-link"
                  onClick={() => soundEngine.playClick()}
                >
                  Open Direct Drive Folder ↗
                </a>
              )}
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="reader-footer-link"
                onClick={() => soundEngine.playClick()}
              >
                {book.source || "Open Official Book Source"} ↗
              </a>
            </div>
          </aside>

          {/* Right Pane: In-App PDF / Embedded Book Viewer */}
          <div className="reader-viewer-pane">
            {activeChapter && (
              <div className="reader-viewer-toolbar">
                <div className="reader-active-meta">
                  <span className="reader-active-badge">CH {activeChapter.number}</span>
                  <div>
                    <h3>{activeChapter.title}</h3>
                    <small>{activeChapter.part || book.publisher}</small>
                  </div>
                </div>

                <div className="reader-viewer-actions">
                  <button
                    type="button"
                    className="reader-nav-btn"
                    disabled={selectedChapterIdx <= 0}
                    onClick={() => handleSelectChapter(selectedChapterIdx - 1)}
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    className="reader-nav-btn"
                    disabled={selectedChapterIdx >= chapters.length - 1}
                    onClick={() => handleSelectChapter(selectedChapterIdx + 1)}
                  >
                    Next →
                  </button>
                  {activeDownloadUrl && (
                    <a
                      href={activeDownloadUrl}
                      download={isSameOriginDownload(activeDownloadUrl) ? "" : undefined}
                      target={isSameOriginDownload(activeDownloadUrl) ? undefined : "_blank"}
                      rel={isSameOriginDownload(activeDownloadUrl) ? undefined : "noopener noreferrer"}
                      className="reader-action-cta"
                      onClick={() => soundEngine.playClick()}
                    >
                      {isRarFile ? "Download RAR ↓" : "Download ↓"}
                    </a>
                  )}
                  <a
                    href={activeChapter.pdfUrl || activeChapter.portalUrl || sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reader-action-secondary"
                    onClick={() => soundEngine.playClick()}
                  >
                    Open Direct ↗
                  </a>
                </div>
              </div>
            )}

            <div className="reader-canvas-stage">
              {activeEmbedUrl ? (
                <>
                  {!frameLoaded && (
                    <div className="reader-loading-overlay" aria-live="polite">
                      {!frameError && <span className="reader-spinner" aria-hidden="true" />}
                      <p>{frameError
                        ? "This source did not load in the embedded reader."
                        : `Loading ${activeChapter?.title} inside Study Shelf…`}</p>
                      <small>
                        {frameError ? "Open the publisher’s PDF or source directly: " : "If the publisher temporarily throttles embeds, use "}
                        <a
                          href={activeChapter?.pdfUrl || activeChapter?.portalUrl || sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open Direct ↗
                        </a>
                      </small>
                    </div>
                  )}
                  <iframe
                    key={activeEmbedUrl}
                    src={activeEmbedUrl}
                    title={`${book.title} — ${activeChapter?.title || "Reader"}`}
                    className="reader-pdf-iframe"
                    allow="autoplay; fullscreen"
                    onLoad={() => { setFrameLoaded(true); setFrameError(false); }}
                    onError={() => setFrameError(true)}
                  />
                </>
              ) : (
                <div className="reader-external-stage">
                  <div className={`reader-cover-preview cover-${book.color || "mint"} reader-mini-cover`} aria-hidden="true">
                    <span className="reader-cover-pub">{book.publisher}</span>
                    <strong className="reader-cover-title">{book.cover || book.subject}</strong>
                    <small className="reader-cover-level">{book.level}</small>
                  </div>
                  <div className="reader-external-copy">
                    <span className="eyebrow">DIRECT 1-CLICK RESOURCE LAUNCH</span>
                    <h4>{activeChapter ? activeChapter.title : book.title}</h4>
                    <p>
                      {activeChapter?.note || book.description}
                    </p>
                    <p className="reader-external-hint">
                      This archive mirror opens directly on {book.publisher} or its Google Drive folder so you can download or view the exact chapter PDF in 1 click.
                    </p>
                    <div className="reader-external-buttons">
                      {activeDownloadUrl && (
                        <a
                          href={activeDownloadUrl}
                          download={isSameOriginDownload(activeDownloadUrl) ? "" : undefined}
                          target={isSameOriginDownload(activeDownloadUrl) ? undefined : "_blank"}
                          rel={isSameOriginDownload(activeDownloadUrl) ? undefined : "noopener noreferrer"}
                          className="hero-cta"
                          onClick={() => soundEngine.playClick()}
                        >
                          {isRarFile ? "Download Archive (.rar) ↓" : "Download Resource ↓"}
                        </a>
                      )}
                      <a
                        href={activeChapter?.portalUrl || sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="reader-action-secondary"
                        onClick={() => soundEngine.playClick()}
                      >
                        Open {activeChapter?.title ? "Selected Section" : "Source"} ↗
                      </a>
                      {book.directDriveUrl && (
                        <a
                          href={book.directDriveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="reader-action-secondary"
                          onClick={() => soundEngine.playClick()}
                        >
                          Direct Google Drive ↗
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
