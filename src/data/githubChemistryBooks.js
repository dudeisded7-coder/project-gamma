// Complete catalog of books, coaching modules, PYQ compendiums, and Chemistry classics
// indexed from https://github.com/tanush-saha/resources-IIT-JEE-Chemistry-Books

export const githubRepoUrl = "https://github.com/tanush-saha/resources-IIT-JEE-Chemistry-Books";

export function ghRaw(file) {
  return `https://raw.githubusercontent.com/tanush-saha/resources-IIT-JEE-Chemistry-Books/master/${encodeURIComponent(file)}`;
}

function safeSlug(str) {
  return str
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96);
}

export function ghProxyView(file) {
  return `/api/pdf-proxy?url=${encodeURIComponent(ghRaw(file))}`;
}

export function ghProxyDownload(file, label, ext = "pdf") {
  const filename = `${safeSlug(label)}.${ext}`;
  return `/api/pdf-proxy?url=${encodeURIComponent(ghRaw(file))}&download=1&name=${encodeURIComponent(filename)}`;
}

// Tuple format:
// [code, title, author, subject, examFocus, resourceKind, fileOrRepo, format]
// format: "pdf" | "rar" | "repo"
const RAW_ENTRIES = [
  // ==================== m1..m88 DIRECT FILES & SUB-REPOS ====================
  ["m1", "Maths Wonder", "Alfred S. Posamentier", "Mathematics", ["JEE"], "book", "m1.pdf", "pdf"],
  ["m2", "Trigonometry Demystified", "Stan Gibilisco", "Mathematics", ["JEE"], "book", "m2.pdf", "pdf"],
  ["m3", "Career Numbers", "Rebecca Burnett", "Mathematics", ["JEE"], "book", "m3.pdf", "pdf"],
  ["m4", "Measure, Integration and Probability", "Ivan F. Wilde", "Mathematics", ["JEE"], "book", "m4.pdf", "pdf"],
  ["m5", "Number Theory", "David A. Santos", "Mathematics", ["JEE"], "book", "m5.pdf", "pdf"],
  ["m6", "Objective Mathematics for JEE (Archive Bundle)", "S.K. Goyal", "Mathematics", ["JEE"], "book", "m6.rar", "rar"],
  ["m7", "Physical Chemistry Numerical Problems (Archive Bundle)", "P. Bahadur", "Chemistry", ["JEE", "NEET"], "book", "m7.rar", "rar"],
  ["m8", "11 Years JEE Main Chapterwise Solved Papers (2002–2012)", "Arihant Editorial", "Physics", ["JEE"], "pyq", "m8.pdf", "pdf"],
  ["m9", "41 Years JEE Advanced + 17 Years JEE Main Mathematics", "Mamta Batra", "Mathematics", ["JEE"], "pyq", "m9.pdf", "pdf"],
  ["m10", "41 Years JEE Advanced + 17 Years JEE Main Physics (Archive)", "Sunil Batra", "Physics", ["JEE"], "pyq", "m10.rar", "rar"],
  ["m11", "40 Years JEE Advanced + 16 Years JEE Main Chemistry", "O.P. Agarwal", "Chemistry", ["JEE"], "pyq", "m11.pdf", "pdf"],
  ["m12", "IIT Guide for Mathematics", "M.L. Khanna", "Mathematics", ["JEE"], "book", "m12.pdf", "pdf"],
  ["m13", "Mathematics Concept Book for IIT-JEE", "Er. L.K. Sharma", "Mathematics", ["JEE"], "short-notes", "m13.pdf", "pdf"],
  ["m14", "The Handy Math Answer Book", "Thomas E. Svarney", "Mathematics", ["JEE"], "book", "m14.pdf", "pdf"],
  ["m15", "The Handy Science Answer Book", "Naomi E. Balaban", "Physics", ["JEE", "NEET"], "book", "m15.pdf", "pdf"],
  ["m16", "Problems in Physics for JEE", "D.C. Pandey", "Physics", ["JEE"], "book", "m16.pdf", "pdf"],
  ["m17", "Objective Mathematics Volume 1", "R.D. Sharma", "Mathematics", ["JEE"], "book", "m17.pdf", "pdf"],
  ["m18", "Objective Mathematics Volume 2", "R.D. Sharma", "Mathematics", ["JEE"], "book", "m18.pdf", "pdf"],
  ["m19", "Aptitude Test Problems in Physics", "S.S. Krotov", "Physics", ["JEE"], "book", "m19.pdf", "pdf"],
  ["m20", "Problems in Calculus of One Variable", "I.A. Maron", "Mathematics", ["JEE"], "book", "m20.pdf", "pdf"],
  ["m21", "A Collection of Questions and Problems in Physics", "L.A. Sena", "Physics", ["JEE"], "book", "m21.pdf", "pdf"],
  ["m22", "Plane Trigonometry (Parts 1 & 2)", "S.L. Loney", "Mathematics", ["JEE"], "book", "m22.pdf", "pdf"],
  ["m23", "Advanced Problems in Organic Chemistry for JEE", "M.S. Chouhan", "Chemistry", ["JEE"], "book", "m23.pdf", "pdf"],
  ["m24", "Advanced Problems in Organic Chemistry for JEE", "Himanshu Pandey", "Chemistry", ["JEE", "NEET"], "book", "m24.pdf", "pdf"],
  ["m25", "Atkins' Physical Chemistry", "Peter Atkins & Julio de Paula", "Chemistry", ["JEE"], "book", "m25.pdf", "pdf"],
  ["m26", "VMC Chemistry Study Modules (Archive Bundle)", "Vidyamandir Classes", "Chemistry", ["JEE"], "coaching", "m26.rar", "rar"],
  ["m27", "VMC Physics Study Modules (Archive Bundle)", "Vidyamandir Classes", "Physics", ["JEE"], "coaching", "m27.rar", "rar"],
  ["m28", "VMC Mathematics Study Modules (Archive Bundle)", "Vidyamandir Classes", "Mathematics", ["JEE"], "coaching", "m28.rar", "rar"],
  ["m29", "Formula Booklets by R.K. Malik (PCM)", "R.K. Malik", "Mathematics", ["JEE"], "short-notes", "https://github.com/manjunath5496/Formula-Booklets-by-R.k-Malik", "repo"],
  ["m30", "ALLEN JEE Test Series Repository", "ALLEN Career Institute", "Physics", ["JEE"], "test", "https://github.com/manjunath5496/ALLEN-Test-Series", "repo"],
  ["m31", "Bansal Classes Chemistry Study Materials", "Bansal Classes Kota", "Chemistry", ["JEE"], "coaching", "https://github.com/manjunath5496/Bansal-Chemistry-Study-Materials", "repo"],
  ["m32", "Bansal Classes Physics Study Materials", "Bansal Classes Kota", "Physics", ["JEE"], "coaching", "https://github.com/manjunath5496/Bansal-Physics-Study-Materials", "repo"],
  ["m33", "Bansal Classes Mathematics Study Materials", "Bansal Classes Kota", "Mathematics", ["JEE"], "coaching", "https://github.com/manjunath5496/Bansal-Mathematics-Study-Materials", "repo"],
  ["m34", "Resonance Chemistry Study Materials", "Resonance Kota", "Chemistry", ["JEE"], "coaching", "https://github.com/manjunath5496/Resonance-Chemistry-Study-Materials", "repo"],
  ["m35", "Resonance Physics Study Materials", "Resonance Kota", "Physics", ["JEE"], "coaching", "https://github.com/manjunath5496/Resonance-Physics-Study-Materials", "repo"],
  ["m36", "Resonance Formula Booklet 1 (PCM Quick Reference)", "Resonance Kota", "Physics", ["JEE"], "short-notes", "https://github.com/manjunath5496/Resonance-Formula-Booklet-1", "repo"],
  ["m37", "Resonance Formula Booklet 2 (Advanced Formulae)", "Resonance Kota", "Mathematics", ["JEE"], "short-notes", "https://github.com/manjunath5496/Resonance-Formula-Booklet-2", "repo"],
  ["m38", "D.C. Pandey Complete Worked Solutions", "D.C. Pandey / Arihant", "Physics", ["JEE"], "notes", "m38.pdf", "pdf"],
  ["m39", "FIITJEE Chemistry Study Material & Compendium", "FIITJEE Faculty", "Chemistry", ["JEE"], "coaching", "m39.pdf", "pdf"],
  ["m40", "JEE Advanced Weightage Sheet & Practice Test Paper", "Kota Curators", "Physics", ["JEE"], "test", "https://github.com/manjunath5496/JEE-Advanced-Weightage-Sheet-Practise-Test-Paper", "repo"],
  ["m41", "JEE Main Weightage Sheet & Practice Test Paper", "Kota Curators", "Physics", ["JEE"], "test", "https://github.com/manjunath5496/JEE-Main-Weightage-Sheet-Practise-Test-Paper", "repo"],
  ["m42", "Cengage Mathematics · Calculus", "G. Tewani", "Mathematics", ["JEE"], "book", "m42.pdf", "pdf"],
  ["m43", "Cengage Physics · Waves and Thermodynamics", "B.M. Sharma", "Physics", ["JEE"], "book", "m43.pdf", "pdf"],
  ["m44", "Cengage Physics · Electrostatics and Current Electricity", "B.M. Sharma", "Physics", ["JEE"], "book", "m44.pdf", "pdf"],
  ["m45", "Cengage Physics · Mechanics I", "B.M. Sharma", "Physics", ["JEE"], "book", "m45.pdf", "pdf"],
  ["m46", "Cengage Physics · Mechanics II", "B.M. Sharma", "Physics", ["JEE"], "book", "m46.pdf", "pdf"],
  ["m47", "Organic Chemistry Solutions Manual", "L.G. Wade", "Chemistry", ["JEE"], "book", "m47.pdf", "pdf"],
  ["m48", "Higher Algebra (IIT-JEE Classic)", "Hall & Knight", "Mathematics", ["JEE"], "book", "m48.pdf", "pdf"],
  ["m49", "Mathematics Class XI Complete Compendium", "Academic Board", "Mathematics", ["JEE"], "book", "m49.pdf", "pdf"],
  ["m50", "Mathematics Class XII Complete Compendium", "Academic Board", "Mathematics", ["JEE"], "book", "m50.pdf", "pdf"],
  ["m51", "Cengage Mathematics · Algebra", "G. Tewani", "Mathematics", ["JEE"], "book", "m51.pdf", "pdf"],
  ["m52", "Concise Inorganic Chemistry", "J.D. Lee", "Chemistry", ["JEE", "NEET"], "book", "m52.pdf", "pdf"],
  ["m53", "H.C. Verma Complete Solutions for Concepts of Physics", "Bharati Bhawan / Scholars", "Physics", ["JEE", "NEET"], "notes", "m53.pdf", "pdf"],
  ["m54", "Cengage Mathematics · Coordinate Geometry", "G. Tewani", "Mathematics", ["JEE"], "book", "m54.pdf", "pdf"],
  ["m55", "GRB Physical Chemistry Book Repository", "Dr. P. Bahadur / O.P. Tandon", "Chemistry", ["JEE", "NEET"], "book", "https://github.com/manjunath5496/GRB-Physical-Chemistry-Book", "repo"],
  ["m56", "CRC Handbook of Chemistry and Physics (Archive)", "David R. Lide", "Chemistry", ["JEE"], "book", "m56.rar", "rar"],
  ["m57", "Modern Physics for Scientists and Engineers", "Paul A. Tipler & Ralph Llewellyn", "Physics", ["JEE"], "book", "m57.pdf", "pdf"],
  ["m58", "University Physics with Modern Physics", "Hugh D. Young & Roger A. Freedman", "Physics", ["JEE"], "book", "m58.pdf", "pdf"],
  ["m59", "Physics Final Cheat Sheet with Solved Problems", "JEE Revision Collective", "Physics", ["JEE", "NEET"], "short-notes", "m59.pdf", "pdf"],
  ["m60", "A School Geometry", "H.S. Hall & F.H. Stevens", "Mathematics", ["JEE"], "book", "m60.pdf", "pdf"],
  ["m61", "Solutions to I.E. Irodov's Problems in General Physics (Vol. 1)", "Abhay Kumar Singh", "Physics", ["JEE"], "notes", "m61.pdf", "pdf"],
  ["m62", "Solutions to I.E. Irodov's Problems in General Physics (Vol. 2)", "Abhay Kumar Singh", "Physics", ["JEE"], "notes", "m62.pdf", "pdf"],
  ["m63", "Resonance Mathematics Study Materials", "Resonance Kota", "Mathematics", ["JEE"], "coaching", "https://github.com/manjunath5496/Resonance-Mathematics-Study-Materials", "repo"],
  ["m64", "The Elements of Statics and Dynamics (Parts I & II)", "S.L. Loney", "Physics", ["JEE"], "book", "m64.pdf", "pdf"],
  ["m65", "Differential Calculus for Beginners", "Joseph Edwards", "Mathematics", ["JEE"], "book", "m65.pdf", "pdf"],
  ["m66", "ALLEN Handbook of Mathematics", "ALLEN Career Institute", "Mathematics", ["JEE"], "short-notes", "https://github.com/manjunath5496/ALLEN-Handbook-Of-Mathematics", "repo"],
  ["m67", "Fundamental Laws of Mechanics", "I.E. Irodov", "Physics", ["JEE"], "book", "m67.pdf", "pdf"],
  ["m68", "Basic Laws of Electromagnetism", "I.E. Irodov", "Physics", ["JEE"], "book", "m68.pdf", "pdf"],
  ["m69", "A Problem Book in Mathematical Analysis", "G.N. Berman", "Mathematics", ["JEE"], "book", "m69.pdf", "pdf"],
  ["m70", "Integral Calculus for Beginners", "Joseph Edwards", "Mathematics", ["JEE"], "book", "m70.pdf", "pdf"],
  ["m71", "Solutions to the Examples in Higher Algebra", "H.S. Hall & S.R. Knight", "Mathematics", ["JEE"], "notes", "m71.pdf", "pdf"],
  ["m72", "30 Years NEET/AIPMT Chapterwise Papers & Solutions · Biology", "MTG Editorial", "Biology", ["NEET"], "pyq", "https://github.com/manjunath5496/30-Years-NEET-AIPMT-Chapterwise-Paper-and-Solution-Biology", "repo"],
  ["m73", "30 Years NEET/AIPMT Chapterwise Papers & Solutions · Physics", "MTG Editorial", "Physics", ["NEET"], "pyq", "https://github.com/manjunath5496/30-Years-NEET-AIPMT-Chapterwise-Paper-and-Solution-Physics", "repo"],
  ["m74", "30 Years NEET/AIPMT Chapterwise Chemistry", "MTG Editorial", "Chemistry", ["NEET"], "pyq", "m74.pdf", "pdf"],
  ["m75", "MC Sir Mathematics Class Notes", "Manoj Chauhan (MC Sir)", "Mathematics", ["JEE"], "notes", "https://github.com/manjunath5496/MC-Sir-Class-Notes", "repo"],
  ["m76", "PS Sir Chemistry Class Notes (Archive Bundle)", "Prince Singh (PS Sir)", "Chemistry", ["JEE", "NEET"], "notes", "m76.rar", "rar"],
  ["m77", "Resonance Critical Question Bank (Archive Bundle)", "Resonance Kota", "Physics", ["JEE"], "coaching", "m77.rar", "rar"],
  ["m78", "Motion Final Revision Modules for JEE", "Motion Education Kota", "Physics", ["JEE"], "coaching", "https://github.com/manjunath5496/Motion-Final-Revision-Modules-For-JEE", "repo"],
  ["m79", "1300 Math Formulas Handbook", "Alex Svirin", "Mathematics", ["JEE"], "short-notes", "m79.pdf", "pdf"],
  ["m80", "ALLEN Mathematics Study Materials (Archive Bundle)", "ALLEN Kota", "Mathematics", ["JEE"], "coaching", "m80.rar", "rar"],
  ["m81", "ALLEN Chemistry NEET Version Modules (Archive Bundle)", "ALLEN Kota", "Chemistry", ["NEET"], "coaching", "m81.rar", "rar"],
  ["m82", "ALLEN Physics Study Materials Repository", "ALLEN Kota", "Physics", ["JEE", "NEET"], "coaching", "https://github.com/manjunath5496/ALLEN-Physics-Study-Materials", "repo"],
  ["m83", "Aakash Physics World Question Bank (Archive Bundle)", "Aakash Institute", "Physics", ["JEE", "NEET"], "coaching", "m83.rar", "rar"],
  ["m84", "Concepts of Modern Physics", "Arthur Beiser", "Physics", ["JEE"], "book", "m84.pdf", "pdf"],
  ["m85", "S. Chand's Numerical Chemistry for JEE & NEET", "K.D. Sharma", "Chemistry", ["JEE", "NEET"], "book", "m85.pdf", "pdf"],
  ["m86", "1000 Solved Problems in Classical Physics", "Ahmad A. Kamal", "Physics", ["JEE"], "book", "m86.pdf", "pdf"],
  ["m87", "The Pearson Guide to Inorganic Chemistry for IIT-JEE", "Atul Singhal", "Chemistry", ["JEE"], "book", "m87.pdf", "pdf"],
  ["m88", "30 Years NEET/AIPMT Physics MTG Chapterwise", "MTG Editorial", "Physics", ["NEET"], "pyq", "m88.pdf", "pdf"],

  // ==================== CHEMISTRY CLASSICS (ch1..ch33) ====================
  ["ch1", "PiHKAL: A Chemical Love Story", "Alexander & Ann Shulgin", "Chemistry", ["JEE"], "book", "ch1 (1).pdf", "pdf"],
  ["ch2", "Atkins' Physical Chemistry Instructor's Solutions Manual", "Charles Trapp & Marshall Cady", "Chemistry", ["JEE"], "notes", "ch1 (2).pdf", "pdf"],
  ["ch5", "Carbon Chemistry", "Krista West", "Chemistry", ["JEE", "NEET"], "book", "ch1 (5).pdf", "pdf"],
  ["ch6", "Chemistry: An Illustrated Guide to Science", "The Diagram Group", "Chemistry", ["JEE", "NEET"], "book", "ch1 (6).pdf", "pdf"],
  ["ch7", "Chemistry of Space", "David E. Newton", "Chemistry", ["JEE"], "book", "ch1 (7).pdf", "pdf"],
  ["ch9", "What Einstein Told His Cook: Kitchen Science Explained", "Robert L. Wolke", "Chemistry", ["JEE"], "book", "ch1 (9).pdf", "pdf"],
  ["ch11", "Quantitative Chemical Analysis", "Daniel C. Harris", "Chemistry", ["JEE"], "book", "ch1 (11).pdf", "pdf"],
  ["ch12", "Mathematics for Physical Chemistry", "Robert G. Mortimer", "Chemistry", ["JEE"], "book", "ch1 (12).pdf", "pdf"],
  ["ch13", "Physical Chemistry", "Robert G. Mortimer", "Chemistry", ["JEE"], "book", "ch1 (13).pdf", "pdf"],
  ["ch14", "Napoleon's Buttons: 17 Molecules That Changed History", "Penny Le Couteur & Jay Burreson", "Chemistry", ["JEE"], "book", "ch1 (14).pdf", "pdf"],
  ["ch15", "The Periodic Table", "Primo Levi", "Chemistry", ["JEE"], "book", "ch1 (15).pdf", "pdf"],
  ["ch16", "University Chemistry", "Brian B. Laird", "Chemistry", ["JEE"], "book", "https://github.com/manjunath5496/University-Chemistry-Book", "repo"],
  ["ch17", "The Joy of Chemistry: Amazing Science of Familiar Things", "Cathy Cobb & Monty Fetterolf", "Chemistry", ["JEE"], "book", "https://github.com/manjunath5496/The-Joy-of-Chemistry-The-Amazing-Science-of-Familiar-Things-Book", "repo"],
  ["ch17b", "The Chemical History of a Candle", "Michael Faraday", "Chemistry", ["JEE"], "book", "ch1 (17).pdf", "pdf"],
  ["ch18", "The Disappearing Spoon", "Sam Kean", "Chemistry", ["JEE"], "book", "ch1 (18).pdf", "pdf"],
  ["ch19", "A Short History of Chemistry", "Isaac Asimov", "Chemistry", ["JEE"], "book", "ch1 (19).pdf", "pdf"],
  ["ch20", "The 13th Element: The Sordid Tale of Murder, Fire, and Phosphorus", "John Emsley", "Chemistry", ["JEE"], "book", "ch1 (20).pdf", "pdf"],
  ["ch23", "The Practice of Medicinal Chemistry", "Camille Georges Wermuth", "Chemistry", ["NEET", "JEE"], "book", "ch1 (23).pdf", "pdf"],
  ["ch24", "Elements of Physical Chemistry", "Peter Atkins & Julio de Paula", "Chemistry", ["JEE", "NEET"], "book", "ch1 (24).pdf", "pdf"],
  ["ch25", "Chemistry: The Central Science (Archive Bundle)", "Theodore L. Brown et al.", "Chemistry", ["JEE", "NEET"], "book", "ch1 (25).rar", "rar"],
  ["ch25b", "Chemistry: A Molecular Approach", "Nivaldo J. Tro", "Chemistry", ["JEE", "NEET"], "book", "https://github.com/manjunath5496/Chemistry-A-Molecular-Approach-Book", "repo"],
  ["ch29", "A Short History of Nearly Everything", "Bill Bryson", "Chemistry", ["JEE", "NEET"], "book", "ch(29).pdf", "pdf"],
  ["ch31", "Culinary Reactions: The Everyday Chemistry of Cooking", "Simon Quellen Field", "Chemistry", ["JEE"], "book", "ch(31).pdf", "pdf"],
  ["ch32", "The Poisoner's Handbook", "Deborah Blum", "Chemistry", ["JEE", "NEET"], "book", "ch(32).pdf", "pdf"],
  ["ch33", "Advanced Organic Chemistry (Part A & B)", "Francis A. Carey & Richard J. Sundberg", "Chemistry", ["JEE"], "book", "ch(33).pdf", "pdf"],
];

function inferTrack(subject, examFocus) {
  if (subject === "Biology") return "PCB";
  if (examFocus.includes("NEET") && !examFocus.includes("JEE")) return "PCB";
  return "PCM";
}

function buildDescription(title, author, format, code) {
  if (format === "pdf") {
    return `${title} by ${author} — direct PDF from Tanush Saha's IIT-JEE & Chemistry GitHub Vault (${code}). Stream inside Study Shelf or download directly in one click.`;
  }
  if (format === "rar") {
    return `${title} by ${author} — compressed archive bundle (${code}) from Tanush Saha's IIT-JEE & Chemistry GitHub Vault. Download the .rar bundle directly in one click.`;
  }
  return `${title} by ${author} — curated multi-PDF module repository (${code}) linked in Tanush Saha's IIT-JEE & Chemistry GitHub Vault.`;
}

export const GITHUB_VAULT_ENTRIES = RAW_ENTRIES.map(
  ([code, title, author, subject, examFocus, resourceKind, target, format], idx) => {
    const isPdf = format === "pdf";
    const isRar = format === "rar";
    const rawUrl = isPdf || isRar ? ghRaw(target) : target;
    const downloadUrl = isPdf
      ? ghProxyDownload(target, title, "pdf")
      : isRar
        ? ghProxyDownload(target, title, "rar")
        : target;
    const inAppProxyUrl = isPdf ? ghProxyView(target) : null;

    return {
      id: `gh-${code}`,
      code: code.toUpperCase(),
      number: String(idx + 1).padStart(2, "0"),
      title,
      author,
      publisher: "GitHub Vault · Tanush Saha",
      subject,
      track: inferTrack(subject, examFocus),
      level: isPdf ? "Direct In-App PDF · 1-Click Download" : isRar ? "Direct .RAR Bundle Download" : "Multi-PDF GitHub Sub-Repo",
      description: buildDescription(title, author, format, code),
      source: isPdf ? "Download PDF" : isRar ? "Download RAR" : "Open GitHub Repo",
      href: rawUrl,
      rawUrl,
      pdfUrl: isPdf ? rawUrl : null,
      inAppProxyUrl,
      downloadUrl,
      fileFormat: format,
      cover: subject.toUpperCase(),
      resourceKind,
      examFocus,
      type: "open",
    };
  },
);

export const GITHUB_VAULT_CHAPTER_SECTIONS = GITHUB_VAULT_ENTRIES.map((entry, idx) => ({
  number: String(idx + 1).padStart(2, "0"),
  code: entry.code,
  title: `${entry.title} — ${entry.author}`,
  part: `${entry.subject} · ${entry.fileFormat.toUpperCase()} (${entry.code})`,
  portalUrl: entry.rawUrl,
  pdfUrl: entry.pdfUrl,
  inAppProxyUrl: entry.inAppProxyUrl,
  downloadUrl: entry.downloadUrl,
  embedUrl: null,
  note: entry.description,
  kind: entry.pdfUrl ? "pdf" : "external",
}));

export const GITHUB_BOOK_INDEX_MAP = Object.fromEntries(
  GITHUB_VAULT_ENTRIES.map((entry) => [
    entry.id,
    [
      {
        number: "01",
        code: entry.code,
        title: entry.fileFormat === "pdf"
          ? `${entry.title} — Full Book PDF`
          : entry.fileFormat === "rar"
            ? `${entry.title} — Complete Archive (.rar)`
            : `${entry.title} — GitHub Repository`,
        part: `${entry.subject} · ${entry.author}`,
        portalUrl: entry.rawUrl,
        pdfUrl: entry.pdfUrl,
        inAppProxyUrl: entry.inAppProxyUrl,
        downloadUrl: entry.downloadUrl,
        embedUrl: null,
        note: entry.description,
        kind: entry.pdfUrl ? "pdf" : "external",
      },
    ],
  ]),
);

export const githubVaultBook = {
  id: "tanush-iit-jee-chemistry-vault",
  title: "IIT-JEE & Chemistry Classics Complete GitHub Vault (114 Books)",
  author: "Tanush Saha & Curated Masters (Irodov, Atkins, J.D. Lee, Cengage, HCV, Loney, ALLEN, Reso, VMC)",
  publisher: "GitHub Vault · Tanush Saha",
  subject: "Chemistry",
  subjects: ["Chemistry", "Physics", "Mathematics", "Biology"],
  track: "PCM",
  level: "Classes XI–XII · All 114 Direct PDFs & Archives",
  description:
    "The entire resources-IIT-JEE-Chemistry-Books collection indexed inside Study Shelf: 79 direct streamable & downloadable PDFs, 13 module archive bundles (.rar), and 22 Kota & reference sub-repositories.",
  source: "Browse GitHub Repo",
  href: githubRepoUrl,
  cover: "114 BOOKS",
  resourceKind: "book",
  examFocus: ["JEE", "NEET"],
  type: "open",
};

export const githubChemistryCatalog = [githubVaultBook, ...GITHUB_VAULT_ENTRIES];
