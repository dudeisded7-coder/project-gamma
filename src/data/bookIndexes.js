import { courses } from "../curriculum.js";
import { GITHUB_BOOK_INDEX_MAP, GITHUB_VAULT_CHAPTER_SECTIONS } from "./githubChemistryBooks.js";
import { expandedLibraryIndexes } from "./expandedLibraryBooks.js";

function safeFileSlug(str) {
  return String(str || "document")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 90) || "document";
}

export function toDriveEmbedUrl(url) {
  if (!url) return null;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  const folderMatch = url.match(/drive\.google\.com\/drive\/folders\/([^/?]+)/);
  if (folderMatch) return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`;
  return null;
}

export function toDriveDownloadUrl(url) {
  if (!url) return null;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
  const openMatch = url.match(/drive\.google\.com\/open\?id=([^&]+)/);
  if (openMatch) return `https://drive.google.com/uc?export=download&id=${openMatch[1]}`;
  return null;
}

export function toArchiveEmbedUrl(url) {
  if (!url) return null;
  const detailsMatch = url.match(/archive\.org\/details\/([^/?#]+)/);
  if (detailsMatch) return `https://archive.org/embed/${detailsMatch[1]}`;
  return null;
}

export function proxyDownloadUrl(url, title) {
  if (!url) return null;
  if (url.startsWith("/api/pdf-proxy")) {
    return url.includes("download=1") ? url : `${url}&download=1`;
  }
  const cleanPath = url.split("?")[0].split("#")[0].toLowerCase();
  const extMatch = cleanPath.match(/\.(pdf|rar|zip)$/);
  if (!extMatch) return null;
  const ext = extMatch[1];
  const filename = `${safeFileSlug(title)}.${ext}`;
  return `/api/pdf-proxy?url=${encodeURIComponent(url)}&download=1&name=${encodeURIComponent(filename)}`;
}

export function isSameOriginDownload(url) {
  return typeof url === "string" && url.startsWith("/api/");
}

export function getBookDownloadUrl(book, chapter = null) {
  if (chapter) {
    if (chapter.downloadUrl) return chapter.downloadUrl;
    if (chapter.pdfUrl) return proxyDownloadUrl(chapter.pdfUrl, chapter.title) || chapter.pdfUrl;
    if (chapter.portalUrl) {
      const driveDl = toDriveDownloadUrl(chapter.portalUrl);
      if (driveDl) return driveDl;
      const proxied = proxyDownloadUrl(chapter.portalUrl, chapter.title);
      if (proxied) return proxied;
      return chapter.portalUrl;
    }
  }
  if (!book) return null;
  if (book.downloadUrl) return book.downloadUrl;
  if (book.pdfUrl) return proxyDownloadUrl(book.pdfUrl, book.title) || book.pdfUrl;
  if (book.directDriveUrl) {
    return toDriveDownloadUrl(book.directDriveUrl) || book.directDriveUrl;
  }
  if (book.href) {
    return toDriveDownloadUrl(book.href) || proxyDownloadUrl(book.href, book.title) || book.href;
  }
  return null;
}

function ncertCh(bookCode, chNum, title, totalChapters, partLabel) {
  const padded = String(chNum).padStart(2, "0");
  const pdfUrl = `https://ncert.nic.in/textbook/pdf/${bookCode}${padded}.pdf`;
  const portalUrl = `https://ncert.nic.in/textbook.php?${bookCode}=${chNum}-${totalChapters}`;
  return {
    number: padded,
    code: `${bookCode}${padded}`,
    title,
    part: partLabel,
    pdfUrl,
    portalUrl,
    inAppProxyUrl: `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl)}`,
    downloadUrl: `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl)}&download=1&name=${encodeURIComponent(`${bookCode}${padded}_${safeFileSlug(title)}.pdf`)}`,
    kind: "pdf",
  };
}

function ncertBook(groups) {
  return groups.flatMap(({ code, part, titles }) =>
    titles.map((title, idx) => ncertCh(code, idx + 1, title, titles.length, part)),
  );
}

function archiveSection(num, title, part, url, embedUrl, note) {
  const cleanPath = (url || "").split("?")[0].split("#")[0].toLowerCase();
  const isPdf = cleanPath.endsWith(".pdf");
  const isArchive = cleanPath.endsWith(".rar") || cleanPath.endsWith(".zip");
  const downloadUrl =
    isPdf || isArchive
      ? proxyDownloadUrl(url, title)
      : toDriveDownloadUrl(url) || url || null;
  return {
    number: String(num).padStart(2, "0"),
    title,
    part,
    portalUrl: url,
    pdfUrl: isPdf ? url : null,
    inAppProxyUrl: isPdf ? `/api/pdf-proxy?url=${encodeURIComponent(url)}` : null,
    downloadUrl,
    embedUrl: embedUrl || null,
    note,
    kind: isPdf ? "pdf" : embedUrl ? "embed" : "external",
  };
}

function driveFileSection(num, title, part, fileId, note) {
  const viewUrl = `https://drive.google.com/file/d/${fileId}/view?usp=drive_link`;
  return archiveSection(num, title, part, viewUrl, toDriveEmbedUrl(viewUrl), note);
}

function driveFolderSection(num, title, part, folderId, note) {
  const folderUrl = `https://drive.google.com/drive/folders/${folderId}?usp=drive_link`;
  return archiveSection(num, title, part, folderUrl, toDriveEmbedUrl(folderUrl), note);
}

export const BOOK_INDEXES = {
  // ==================== OFFICIAL NCERT TEXTBOOKS (CLASS XI & XII) ====================
  "physics-ncert": ncertBook([
    {
      code: "keph1",
      part: "Part I (keph1)",
      titles: [
        "Units and Measurements",
        "Motion in a Straight Line",
        "Motion in a Plane",
        "Laws of Motion",
        "Work, Energy and Power",
        "System of Particles and Rotational Motion",
        "Gravitation",
      ],
    },
    {
      code: "keph2",
      part: "Part II (keph2)",
      titles: [
        "Mechanical Properties of Solids",
        "Mechanical Properties of Fluids",
        "Thermal Properties of Matter",
        "Thermodynamics",
        "Kinetic Theory",
        "Oscillations",
        "Waves",
      ],
    },
  ]),

  "ncert-physics-12": ncertBook([
    {
      code: "leph1",
      part: "Part I (leph1)",
      titles: [
        "Electric Charges and Fields",
        "Electrostatic Potential and Capacitance",
        "Current Electricity",
        "Moving Charges and Magnetism",
        "Magnetism and Matter",
        "Electromagnetic Induction",
        "Alternating Current",
        "Electromagnetic Waves",
      ],
    },
    {
      code: "leph2",
      part: "Part II (leph2)",
      titles: [
        "Ray Optics and Optical Instruments",
        "Wave Optics",
        "Dual Nature of Radiation and Matter",
        "Atoms",
        "Nuclei",
        "Semiconductor Electronics: Materials, Devices and Simple Circuits",
      ],
    },
  ]),

  "ncert-chemistry-11": ncertBook([
    {
      code: "kech1",
      part: "Part I (kech1)",
      titles: [
        "Some Basic Concepts of Chemistry",
        "Structure of Atom",
        "Classification of Elements and Periodicity in Properties",
        "Chemical Bonding and Molecular Structure",
        "Thermodynamics",
        "Equilibrium",
      ],
    },
    {
      code: "kech2",
      part: "Part II (kech2)",
      titles: [
        "Redox Reactions",
        "Organic Chemistry – Some Basic Principles and Techniques",
        "Hydrocarbons",
      ],
    },
  ]),

  "chemistry-ncert": ncertBook([
    {
      code: "lech1",
      part: "Part I (lech1)",
      titles: [
        "Solutions",
        "Electrochemistry",
        "Chemical Kinetics",
        "The d- and f-Block Elements",
        "Coordination Compounds",
      ],
    },
    {
      code: "lech2",
      part: "Part II (lech2)",
      titles: [
        "Haloalkanes and Haloarenes",
        "Alcohols, Phenols and Ethers",
        "Aldehydes, Ketones and Carboxylic Acids",
        "Amines",
        "Biomolecules",
      ],
    },
  ]),

  "maths-ncert": ncertBook([
    {
      code: "kemh1",
      part: "Class XI (kemh1)",
      titles: [
        "Sets",
        "Relations and Functions",
        "Trigonometric Functions",
        "Complex Numbers and Quadratic Equations",
        "Linear Inequalities",
        "Permutations and Combinations",
        "Binomial Theorem",
        "Sequences and Series",
        "Straight Lines",
        "Conic Sections",
        "Introduction to Three Dimensional Geometry",
        "Limits and Derivatives",
        "Statistics",
        "Probability",
      ],
    },
  ]),

  "ncert-mathematics-12": ncertBook([
    {
      code: "lemh1",
      part: "Part I (lemh1)",
      titles: [
        "Relations and Functions",
        "Inverse Trigonometric Functions",
        "Matrices",
        "Determinants",
        "Continuity and Differentiability",
        "Application of Derivatives",
      ],
    },
    {
      code: "lemh2",
      part: "Part II (lemh2)",
      titles: [
        "Integrals",
        "Application of Integrals",
        "Differential Equations",
        "Vector Algebra",
        "Three Dimensional Geometry",
        "Linear Programming",
        "Probability",
      ],
    },
  ]),

  "ncert-biology-11": ncertBook([
    {
      code: "kebo1",
      part: "Class XI (kebo1)",
      titles: [
        "The Living World",
        "Biological Classification",
        "Plant Kingdom",
        "Animal Kingdom",
        "Morphology of Flowering Plants",
        "Anatomy of Flowering Plants",
        "Structural Organisation in Animals",
        "Cell: The Unit of Life",
        "Biomolecules",
        "Cell Cycle and Cell Division",
        "Photosynthesis in Higher Plants",
        "Respiration in Plants",
        "Plant Growth and Development",
        "Breathing and Exchange of Gases",
        "Body Fluids and Circulation",
        "Excretory Products and their Elimination",
        "Locomotion and Movement",
        "Neural Control and Coordination",
        "Chemical Coordination and Integration",
      ],
    },
  ]),

  "biology-ncert": ncertBook([
    {
      code: "lebo1",
      part: "Class XII (lebo1)",
      titles: [
        "Sexual Reproduction in Flowering Plants",
        "Human Reproduction",
        "Reproductive Health",
        "Principles of Inheritance and Variation",
        "Molecular Basis of Inheritance",
        "Evolution",
        "Human Health and Disease",
        "Microbes in Human Welfare",
        "Biotechnology: Principles and Processes",
        "Biotechnology and its Applications",
        "Organisms and Populations",
        "Ecosystem",
        "Biodiversity and Conservation",
      ],
    },
  ]),

  "ncert-accountancy-11": ncertBook([
    {
      code: "keac1",
      part: "Financial Accounting I (keac1)",
      titles: [
        "Introduction to Accounting",
        "Theory Base of Accounting",
        "Recording of Transactions – I",
        "Recording of Transactions – II",
        "Bank Reconciliation Statement",
        "Trial Balance and Rectification of Errors",
        "Depreciation, Provisions and Reserves",
      ],
    },
    {
      code: "keac2",
      part: "Financial Accounting II (keac2)",
      titles: [
        "Financial Statements – I",
        "Financial Statements – II",
      ],
    },
  ]),

  "ncert-accountancy-12": ncertBook([
    {
      code: "leac1",
      part: "Partnership Accounts (leac1)",
      titles: [
        "Accounting for Partnership: Basic Concepts",
        "Reconstitution of a Partnership Firm – Admission of a Partner",
        "Reconstitution of a Partnership Firm – Retirement/Death of a Partner",
        "Dissolution of Partnership Firm",
      ],
    },
    {
      code: "leac2",
      part: "Company Accounts & Analysis (leac2)",
      titles: [
        "Accounting for Share Capital",
        "Issue and Redemption of Debentures",
        "Financial Statements of a Company",
        "Analysis of Financial Statements",
        "Accounting Ratios",
        "Cash Flow Statement",
      ],
    },
  ]),

  "ncert-business-studies-11": ncertBook([
    {
      code: "kebs1",
      part: "Class XI (kebs1)",
      titles: [
        "Business, Trade and Commerce",
        "Forms of Business Organisation",
        "Private, Public and Global Enterprises",
        "Business Services",
        "Emerging Modes of Business",
        "Social Responsibilities of Business and Business Ethics",
        "Formation of a Company",
        "Sources of Business Finance",
        "MSME and Business Entrepreneurship",
        "Internal Trade",
        "International Business",
      ],
    },
  ]),

  "ncert-business-studies-12": ncertBook([
    {
      code: "lebs1",
      part: "Part I: Principles & Functions (lebs1)",
      titles: [
        "Nature and Significance of Management",
        "Principles of Management",
        "Business Environment",
        "Planning",
        "Organising",
        "Staffing",
        "Directing",
        "Controlling",
      ],
    },
    {
      code: "lebs2",
      part: "Part II: Business Finance & Marketing (lebs2)",
      titles: [
        "Financial Management",
        "Marketing",
        "Consumer Protection",
      ],
    },
  ]),

  "ncert-economics-11": ncertBook([
    {
      code: "kest1",
      part: "Statistics for Economics (kest1)",
      titles: [
        "Introduction",
        "Collection of Data",
        "Organisation of Data",
        "Presentation of Data",
        "Measures of Central Tendency",
        "Correlation",
        "Index Numbers",
        "Use of Statistical Tools",
      ],
    },
    {
      code: "keec1",
      part: "Indian Economic Development (keec1)",
      titles: [
        "Indian Economy on the Eve of Independence",
        "Indian Economy 1950–1990",
        "Liberalisation, Privatisation and Globalisation",
        "Human Capital Formation in India",
        "Rural Development",
        "Employment: Growth, Informalisation and Other Issues",
        "Environment and Sustainable Development",
        "Comparative Development Experiences of India and Its Neighbours",
      ],
    },
  ]),

  "ncert-economics-12": ncertBook([
    {
      code: "leec1",
      part: "Introductory Macroeconomics (leec1)",
      titles: [
        "Introduction",
        "National Income Accounting",
        "Money and Banking",
        "Determination of Income and Employment",
        "Government Budget and the Economy",
        "Open Economy Macroeconomics",
      ],
    },
    {
      code: "leec2",
      part: "Introductory Microeconomics (leec2)",
      titles: [
        "Introduction",
        "Theory of Consumer Behaviour",
        "Production and Costs",
        "The Theory of the Firm under Perfect Competition",
        "Market Equilibrium",
      ],
    },
  ]),

  "ncert-history-11": ncertBook([
    {
      code: "kehs1",
      part: "Themes in World History (kehs1)",
      titles: [
        "Writing and City Life",
        "An Empire Across Three Continents",
        "Nomadic Empires",
        "The Three Orders",
        "Changing Cultural Traditions",
        "Displacing Indigenous Peoples",
        "Paths to Modernisation",
      ],
    },
  ]),

  "ncert-history-12": ncertBook([
    {
      code: "lehs1",
      part: "Part I (lehs1)",
      titles: [
        "Bricks, Beads and Bones: The Harappan Civilisation",
        "Kings, Farmers and Towns",
        "Kinship, Caste and Class",
        "Thinkers, Beliefs and Buildings",
      ],
    },
    {
      code: "lehs2",
      part: "Part II (lehs2)",
      titles: [
        "Through the Eyes of Travellers",
        "Bhakti-Sufi Traditions",
        "An Imperial Capital: Vijayanagara",
        "Peasants, Zamindars and the State",
      ],
    },
    {
      code: "lehs3",
      part: "Part III (lehs3)",
      titles: [
        "Colonialism and the Countryside",
        "Rebels and the Raj",
        "Mahatma Gandhi and the Nationalist Movement",
        "Framing the Constitution",
      ],
    },
  ]),

  "ncert-geography-11": ncertBook([
    {
      code: "kegy2",
      part: "Fundamentals of Physical Geography (kegy2)",
      titles: [
        "Geography as a Discipline",
        "The Origin and Evolution of the Earth",
        "Interior of the Earth",
        "Distribution of Oceans and Continents",
        "Geomorphic Processes",
        "Landforms and their Evolution",
        "Composition and Structure of Atmosphere",
        "Solar Radiation, Heat Balance and Temperature",
      ],
    },
    {
      code: "kegy1",
      part: "India Physical Environment (kegy1)",
      titles: [
        "India — Location",
        "Structure and Physiography",
        "Drainage System",
        "Climate",
        "Natural Vegetation",
        "Natural Hazards and Disasters",
      ],
    },
  ]),

  "ncert-geography-12": ncertBook([
    {
      code: "legy1",
      part: "Fundamentals of Human Geography (legy1)",
      titles: [
        "Human Geography Nature and Scope",
        "The World Population Distribution, Density and Growth",
        "Human Development",
        "Primary Activities",
        "Secondary Activities",
        "Tertiary and Quaternary Activities",
        "Transport and Communication",
        "International Trade",
      ],
    },
    {
      code: "legy2",
      part: "India: People and Economy (legy2)",
      titles: [
        "Population: Distribution, Density, Growth and Composition",
        "Human Settlements",
        "Land Resources and Agriculture",
        "Water Resources",
        "Mineral and Energy Resources",
        "Planning and Sustainable Development in Indian Context",
        "Transport and Communication",
        "International Trade",
        "Geographical Perspective on Selected Issues",
      ],
    },
  ]),

  "ncert-political-science-11": ncertBook([
    {
      code: "keps2",
      part: "Indian Constitution at Work (keps2)",
      titles: [
        "Constitution: Why and How?",
        "Rights in the Indian Constitution",
        "Election and Representation",
        "Executive",
        "Legislature",
        "Judiciary",
        "Federalism",
        "Local Governments",
      ],
    },
    {
      code: "keps1",
      part: "Political Theory (keps1)",
      titles: [
        "Political Theory: An Introduction",
        "Freedom",
        "Equality",
        "Social Justice",
        "Rights",
        "Citizenship",
        "Nationalism",
        "Secularism",
      ],
    },
  ]),

  "ncert-political-science-12": ncertBook([
    {
      code: "leps1",
      part: "Contemporary World Politics (leps1)",
      titles: [
        "The End of Bipolarity",
        "Contemporary Centres of Power",
        "Contemporary South Asia",
        "International Organisations",
        "Security in the Contemporary World",
        "Environment and Natural Resources",
        "Globalisation",
      ],
    },
    {
      code: "leps2",
      part: "Politics in India Since Independence (leps2)",
      titles: [
        "Challenges of Nation Building",
        "Era of One-Party Dominance",
        "Politics of Planned Development",
        "India's External Relations",
        "Challenges to and Restoration of the Congress System",
        "The Crisis of Democratic Order",
        "Regional Aspirations",
        "Recent Developments in Indian Politics",
      ],
    },
  ]),

  "ncert-sociology-11": ncertBook([
    {
      code: "kesy1",
      part: "Introducing Sociology (kesy1)",
      titles: [
        "Sociology and Society",
        "Terms, Concepts and their Use in Sociology",
        "Understanding Social Institutions",
        "Culture and Socialisation",
        "Doing Sociology: Research Methods",
      ],
    },
    {
      code: "kesy2",
      part: "Understanding Society (kesy2)",
      titles: [
        "Social Structure, Stratification and Social Processes in Society",
        "Social Change and Social Order in Rural and Urban Society",
        "Environment and Society",
        "Introducing Western Sociologists",
        "Indian Sociologists",
      ],
    },
  ]),

  "ncert-sociology-12": ncertBook([
    {
      code: "lesy1",
      part: "Indian Society (lesy1)",
      titles: [
        "Introducing Indian Society",
        "The Demographic Structure of the Indian Society",
        "Social Institutions: Continuity and Change",
        "The Market as a Social Institution",
        "Patterns of Social Inequality and Exclusion",
        "The Challenges of Cultural Diversity",
        "Suggestions for Project Work",
      ],
    },
    {
      code: "lesy2",
      part: "Social Change and Development in India (lesy2)",
      titles: [
        "Structural Change",
        "Cultural Change",
        "The Story of Indian Democracy",
        "Change and Development in Rural Society",
        "Change and Development in Industrial Society",
        "Globalisation and Social Change",
        "Mass Media and Communications",
        "Social Movements",
      ],
    },
  ]),

  "ncert-psychology-11": ncertBook([
    {
      code: "kepy1",
      part: "Psychology Class XI (kepy1)",
      titles: [
        "What is Psychology?",
        "Methods of Enquiry in Psychology",
        "Human Development",
        "Sensory, Attentional and Perceptual Processes",
        "Learning",
        "Human Memory",
        "Thinking",
        "Motivation and Emotion",
      ],
    },
  ]),

  "ncert-psychology-12": ncertBook([
    {
      code: "lepy1",
      part: "Psychology Class XII (lepy1)",
      titles: [
        "Variations in Psychological Attributes",
        "Self and Personality",
        "Meeting Life Challenges",
        "Psychological Disorders",
        "Therapeutic Approaches",
        "Attitude and Social Cognition",
        "Social Influence and Group Processes",
      ],
    },
  ]),

  // ==================== REFERENCE BOOKS, ARCHIVES & COACHING MODULES ====================
  "hcv-physics-vol1": [
    "Introduction to Physics", "Physics and Mathematics", "Rest and Motion: Kinematics",
    "The Forces", "Newton's Laws of Motion", "Friction", "Circular Motion",
    "Work and Energy", "Centre of Mass, Linear Momentum, Collision", "Rotational Mechanics",
    "Gravitation", "Simple Harmonic Motion", "Fluid Mechanics",
    "Some Mechanical Properties of Matter", "Wave Motion and Waves on a String",
    "Sound Waves", "Light Waves", "Geometrical Optics", "Optical Instruments",
    "Dispersion and Spectra", "Speed of Light", "Photometry",
  ].map((title, i) =>
    archiveSection(
      i + 1,
      title,
      "Volume 1 · Class XI & Optics",
      "https://jeearchive.in/physics/hc-verma",
      null,
      "Open direct download mirror on JEE Archive",
    ),
  ),

  "hcv-physics-vol2": [
    "Heat and Temperature", "Kinetic Theory of Gases", "Calorimetry", "Laws of Thermodynamics",
    "Specific Heat Capacities of Gases", "Heat Transfer", "Electric Field and Potential",
    "Gauss's Law", "Capacitors", "Electric Current in Conductors",
    "Thermal and Chemical Effects of Electric Current", "Magnetic Field",
    "Magnetic Field due to a Current", "Permanent Magnets", "Magnetic Properties of Matter",
    "Electromagnetic Induction", "Alternating Current", "Electromagnetic Waves",
    "Electric Current through Gases", "Photoelectric Effect and Wave-Particle Duality",
    "Bohr's Model and Physics of the Atom", "X-rays", "Semiconductors and Semiconductor Devices",
    "The Nucleus", "The Special Theory of Relativity",
  ].map((title, i) =>
    archiveSection(
      i + 23,
      title,
      "Volume 2 · Thermal, Electromagnetism & Modern Physics",
      "https://jeearchive.in/physics/hc-verma",
      null,
      "Open direct download mirror on JEE Archive",
    ),
  ),

  "pw-prayas-yakeen-modules": [
    archiveSection(1, "PW Prayas / Arjuna / Lakshya JEE Complete Folder", "Physics Wallah (Google Drive)", "https://drive.google.com/drive/folders/1fQrQP3UP6dfZL1xqaBQvIo1g2TgNyiJ-?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1fQrQP3UP6dfZL1xqaBQvIo1g2TgNyiJ-?usp=drive_link"), "Direct PW Modules & DPPs folder indexed on jearchive.in"),
    archiveSection(2, "JEE Archive PW Material Hub", "Physics Wallah · JEE Archive", "https://jeearchive.in/material/pw-material", null, "All PW JEE module links & mirrors"),
    archiveSection(3, "SKC Sir (PW) Physics Handwritten Class Notes", "Physics Wallah · Physics", "https://jeearchive.in/physics/skc-sir-pw", null, "Direct SKC Sir physics notes on jearchive.in"),
    archiveSection(4, "SKC Physics Crush — Class 11 Revision Book", "Physics Wallah · Class XI", "https://jeearchive.in/physics/skc-physics-crush-class-11", null, "Direct Class XI quick revision PDF"),
    archiveSection(5, "SKC Physics Crush — Class 12 Revision Book", "Physics Wallah · Class XII", "https://jeearchive.in/physics/skc-physics-crush-class-12", null, "Direct Class XII quick revision PDF"),
    archiveSection(6, "PW Rankers & AITS Test Series (NEET Archive)", "Physics Wallah · NEET Tests", "https://neetarchive.in/testseries/pw-rankers-test-series", null, "PW NEET Rankers Test Series papers"),
  ],

  "allen-classroom-material-complete": [
    archiveSection(1, "ALLEN JEE Main & Advanced Modules (JEE Archive)", "ALLEN Kota · PCM", "https://jeearchive.in/material/allen-material", null, "Topicwise O1/O2/S1/S2 exercises on jearchive.in"),
    archiveSection(2, "ALLEN NEET Modules — Complete Drive Bundle", "ALLEN Kota · PCB (Google Drive)", "https://drive.google.com/drive/folders/1YG4TzRkp2BZrUMu6VmB5qAHoImkrHKlV?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1YG4TzRkp2BZrUMu6VmB5qAHoImkrHKlV?usp=drive_link"), "Direct ALLEN NEET modules folder from neetarchive.in"),
    archiveSection(3, "ALLEN NEET Physics, Chemistry & Biology Hub", "ALLEN Kota · NEET Archive", "https://neetarchive.in/material/allen-material", null, "Full chapter-by-chapter ALLEN NEET DLP folders"),
    archiveSection(4, "ALLEN JEE Test Series Papers", "ALLEN Kota · Tests", "https://jeearchive.in/testseries/allen-test-series", null, "ALLEN Leader & Score papers"),
  ],

  "resonance-dlp-rank-booster": [
    archiveSection(1, "Resonance Complete DLP Modules (Google Drive)", "Resonance Kota · Direct Drive", "https://drive.google.com/drive/folders/1nOTrCt86deQXleudP2_3uzUYlBoRlYy6?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1nOTrCt86deQXleudP2_3uzUYlBoRlYy6?usp=drive_link"), "Direct Google Drive folder from jearchive.in"),
    archiveSection(2, "Resonance Material Page on JEE Archive", "Resonance · Overview & Mirrors", "https://jeearchive.in/material/resonance-material", null, "Sheets, DPPs, and Rank Booster sets"),
  ],

  "fiitjee-gmp-modules": [
    archiveSection(1, "FIITJEE GMP & Modules (Google Drive)", "FIITJEE · Direct Drive", "https://drive.google.com/drive/folders/1kKxRVeBbbDaLre79u4EfkL9VbKa6SAUV?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1kKxRVeBbbDaLre79u4EfkL9VbKa6SAUV?usp=drive_link"), "Direct Google Drive folder from jearchive.in"),
    archiveSection(2, "FIITJEE Material Page on JEE Archive", "FIITJEE · JEE Archive", "https://jeearchive.in/material/fitjee-material", null, "Grand Masters Package & classroom workbooks"),
    archiveSection(3, "FIITJEE AITS Test Series", "FIITJEE · Test Series", "https://jeearchive.in/testseries/fitjee-test-series", null, "FIITJEE All India Test Series archive"),
  ],

  "aakash-aiats-momentum-modules": [
    archiveSection(1, "Aakash NEET Modules (Google Drive Folder 1)", "Aakash Medical · Direct Drive", "https://drive.google.com/drive/folders/1eomT4UoAdl5hdmV7yWoUZSOiIiwY1DIM?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1eomT4UoAdl5hdmV7yWoUZSOiIiwY1DIM?usp=drive_link"), "Direct Aakash NEET modules from neetarchive.in"),
    archiveSection(2, "Aakash AIATS Test Series & Modules (Google Drive 2)", "Aakash · Direct Drive", "https://drive.google.com/drive/folders/1AhtqEsljlaJoht7XpppDsAo-vQgEO14m?usp=sharing", toDriveEmbedUrl("https://drive.google.com/drive/folders/1AhtqEsljlaJoht7XpppDsAo-vQgEO14m?usp=sharing"), "Direct AIATS folder from neetarchive.in"),
    archiveSection(3, "Aakash JEE Modules (Google Drive)", "Aakash JEE · Direct Drive", "https://drive.google.com/drive/folders/1AToYejRjCO2WI1MqCMYQ_-SuWtmiQcEx?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/drive/folders/1AToYejRjCO2WI1MqCMYQ_-SuWtmiQcEx?usp=drive_link"), "Direct Aakash JEE folder from jearchive.in"),
  ],

  "black-book-maths-vikas-gupta": [
    archiveSection(1, "Black Book — Complete Question Book PDF (Google Drive)", "Vikas Gupta · Problems", "https://drive.google.com/file/d/1XsEiWB0-F4OzLaMZ6EeLXlLBRneFtfth/view?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/file/d/1XsEiWB0-F4OzLaMZ6EeLXlLBRneFtfth/view?usp=drive_link"), "Direct in-app PDF reader via Google Drive preview"),
    archiveSection(2, "Black Book — Complete Solutions Manual PDF (Google Drive)", "Vikas Gupta · Solutions", "https://drive.google.com/file/d/1TLflUIIqh-b4krWwB-frF_KE7nsFd8KC/view?usp=drive_link", toDriveEmbedUrl("https://drive.google.com/file/d/1TLflUIIqh-b4krWwB-frF_KE7nsFd8KC/view?usp=drive_link"), "Full worked solution key in-app"),
    archiveSection(3, "Functions, Limits, Continuity & Differentiability", "Calculus Section", "https://jeearchive.in/maths/black-book", null, "Source index on jearchive.in"),
    archiveSection(4, "Definite Integration, Area & Differential Equations", "Calculus Section", "https://jeearchive.in/maths/black-book", null, "Source index on jearchive.in"),
    archiveSection(5, "Quadratic Equations, Complex Numbers, P&C & Probability", "Algebra Section", "https://jeearchive.in/maths/black-book", null, "Source index on jearchive.in"),
    archiveSection(6, "Circle, Parabola, Ellipse, Hyperbola & Vectors 3D", "Coordinate & Vectors", "https://jeearchive.in/maths/black-book", null, "Source index on jearchive.in"),
  ],

  "sl-loney-plane-trigonometry-complete": [
    archiveSection(1, "Full Interactive Book — Plane Trigonometry (Internet Archive)", "Parts 1 & 2 Complete", "https://archive.org/details/planetrigonomet00lonegoog", toArchiveEmbedUrl("https://archive.org/details/planetrigonomet00lonegoog"), "Read full S.L. Loney inline inside Study Shelf"),
    archiveSection(2, "Measurement of Angles & Trigonometrical Ratios", "Part I · Ch. 1–4", "https://jeearchive.in/maths/sl-loney", null, "Circular measure, identities & quadrant rules"),
    archiveSection(3, "Compound Angles, Transformation & Multiple Angles", "Part I · Ch. 5–9", "https://jeearchive.in/maths/sl-loney", null, "Addition theorems & factorisation"),
    archiveSection(4, "Properties of Triangles, Heights & Distances", "Part I · Ch. 13–17", "https://jeearchive.in/maths/sl-loney", null, "Sine/Cosine rules, circumcircle & incircle"),
    archiveSection(5, "De Moivre's Theorem, Exponential & Gregory's Series", "Part II · Advanced", "https://jeearchive.in/maths/sl-loney", null, "Higher analytical trigonometry"),
  ],

  "sl-loney-coordinate-geometry-complete": [
    archiveSection(1, "Full Interactive Book — Elements of Coordinate Geometry", "Internet Archive Embed", "https://archive.org/details/elementscoordin01lonegoog", toArchiveEmbedUrl("https://archive.org/details/elementscoordin01lonegoog"), "Read full S.L. Loney Coordinate Geometry inline"),
    archiveSection(2, "Cartesian & Polar Coordinates · The Straight Line", "Ch. 1–6", "https://jeearchive.in/maths/sl-loney", null, "JEE Archive S.L. Loney repository"),
    archiveSection(3, "Pairs of Straight Lines & The Circle", "Ch. 7–10", "https://jeearchive.in/maths/sl-loney", null, "Tangents, normals & radical axis"),
    archiveSection(4, "The Parabola, Ellipse & Hyperbola", "Ch. 11–14", "https://jeearchive.in/maths/sl-loney", null, "Conic sections & polar equations"),
  ],

  "hall-knight-higher-algebra-complete": [
    archiveSection(1, "Full Interactive Book — Higher Algebra (Hall & Knight)", "Internet Archive Embed", "https://archive.org/details/higheralgebraase00hallrich", toArchiveEmbedUrl("https://archive.org/details/higheralgebraase00hallrich"), "Read full Hall & Knight inline inside Study Shelf"),
    archiveSection(2, "Ratio, Proportion, Progressions (AP, GP, HP) & Quadratics", "Ch. 1–10", "https://jeearchive.in/maths/higher-algebra-hall-knight", null, "JEE Archive Hall & Knight mirror"),
    archiveSection(3, "Permutations, Combinations, Binomial Theorem & Logarithms", "Ch. 11–18", "https://jeearchive.in/maths/higher-algebra-hall-knight", null, "Combinatorics & exponential series"),
    archiveSection(4, "Inequalities, Theory of Equations & Determinants", "Ch. 19–35", "https://jeearchive.in/maths/higher-algebra-hall-knight", null, "AM-GM, Cauchy-Schwarz & polynomials"),
  ],

  "hardy-pure-mathematics": [
    archiveSection(1, "Full PDF Book — A Course of Pure Mathematics (In-App PDF)", "G.H. Hardy · Direct PDF", "https://ia803106.us.archive.org/32/items/acourseofpuremat38769gut/38769-pdf.pdf", null, "Direct PDF rendered inline via Study Shelf proxy"),
  ],

  "history-of-mathematics": [
    archiveSection(1, "Full PDF Book — A History of Mathematics (In-App PDF)", "D.E. Smith · Direct PDF", "https://ia800602.us.archive.org/0/items/ahistoryofmathem31061gut/31061-pdf.pdf", null, "Direct PDF rendered inline via Study Shelf proxy"),
  ],

  // ==================== GITHUB CHEMISTRY & IIT-JEE VAULT (114 ITEMS) ====================
  "tanush-iit-jee-chemistry-vault": GITHUB_VAULT_CHAPTER_SECTIONS,
  ...GITHUB_BOOK_INDEX_MAP,

  // ==================== MULTI-VOLUME JEE ARCHIVE & NEET ARCHIVE INDEXES ====================
  "sl-arora-physics-archive": [
    driveFileSection(1, "S.L. Arora New Simplified Physics — Volume 1", "Class XI–XII · Direct Drive PDF", "1RLCRy8YGlXpYRSNtJvGF3jfclyn9AwUS", "Direct PDF preview & 1-click download via Google Drive"),
    driveFileSection(2, "S.L. Arora New Simplified Physics — Volume 2", "Class XI–XII · Direct Drive PDF", "1dXEYrjyii-awtieBMBdYgeBs9-V-z7VK", "Direct PDF preview & 1-click download via Google Drive"),
    archiveSection(3, "JEE Archive S.L. Arora Page", "JEE Archive", "https://jeearchive.in/physics/sl-arora", null, "Verified mirror page on jearchive.in"),
  ],

  "amit-m-aggarwal-skills-maths": [
    driveFileSection(1, "Algebra — Skills in Mathematics", "Arihant · Amit M. Agarwal", "1taMZCLVPoxZup9JYGBBrjzMbUh2-_aYd", "Direct Google Drive PDF"),
    driveFileSection(2, "Trigonometry — Skills in Mathematics", "Arihant · Amit M. Agarwal", "1voD92T_Cg-pdKmEC4DQdT8CAwKZyWZw-", "Direct Google Drive PDF"),
    driveFileSection(3, "Coordinate Geometry — Skills in Mathematics", "Arihant · Dr. S.K. Goyal", "1Ps-9PDzFJ3ocmL39T5SmLvx4VFPF3fPW", "Direct Google Drive PDF"),
    driveFileSection(4, "Differential Calculus — Skills in Mathematics", "Arihant · Amit M. Agarwal", "1mhqNH83JRSeKUYv183W4ImNvkUq7daE0", "Direct Google Drive PDF"),
    driveFileSection(5, "Integral Calculus — Skills in Mathematics", "Arihant · Amit M. Agarwal", "1xGln-B_y5WG-SSg0KwovrnphwsGV7fSp", "Direct Google Drive PDF"),
    driveFileSection(6, "Vectors & 3D Geometry — Skills in Mathematics", "Arihant · Amit M. Agarwal", "1hNVFQUhWoYOdLKr0yLNg7n1WUTfmTT6s", "Direct Google Drive PDF"),
    driveFileSection(7, "Play with Graphs — Amit M. Agarwal", "Arihant · Graphical Transformations", "1KNWSfA0NfiLCoPFV8aEnilJ4rtCXJYjz", "Direct Google Drive PDF"),
  ],

  "arihant-skills-differential-calculus": [
    driveFileSection(1, "Differential Calculus — Amit M. Agarwal PDF", "Arihant · Direct Drive PDF", "1mhqNH83JRSeKUYv183W4ImNvkUq7daE0", "Full Differential Calculus textbook"),
    driveFileSection(2, "Play with Graphs — Companion Book PDF", "Arihant · Direct Drive PDF", "1KNWSfA0NfiLCoPFV8aEnilJ4rtCXJYjz", "Curve sketching & graphical transformations"),
  ],
  "arihant-skills-integral-calculus": [
    driveFileSection(1, "Integral Calculus — Amit M. Agarwal PDF", "Arihant · Direct Drive PDF", "1xGln-B_y5WG-SSg0KwovrnphwsGV7fSp", "Indefinite, definite integrals, area & differential equations"),
  ],
  "arihant-skills-coordinate-geometry": [
    driveFileSection(1, "Coordinate Geometry — S.K. Goyal PDF", "Arihant · Direct Drive PDF", "1Ps-9PDzFJ3ocmL39T5SmLvx4VFPF3fPW", "Straight lines, circles, parabola, ellipse & hyperbola"),
  ],
  "arihant-skills-vectors-3d": [
    driveFileSection(1, "Vectors & 3D Geometry — Amit M. Agarwal PDF", "Arihant · Direct Drive PDF", "1hNVFQUhWoYOdLKr0yLNg7n1WUTfmTT6s", "Vector algebra, scalar/vector triple products & 3D planes"),
  ],
  "arihant-skills-trigonometry": [
    driveFileSection(1, "Trigonometry — Amit M. Agarwal PDF", "Arihant · Direct Drive PDF", "1voD92T_Cg-pdKmEC4DQdT8CAwKZyWZw-", "Identities, equations, inverse trigo & SOT"),
  ],
  "arihant-skills-algebra": [
    driveFileSection(1, "Algebra — S.K. Goyal PDF", "Arihant · Direct Drive PDF", "1taMZCLVPoxZup9JYGBBrjzMbUh2-_aYd", "Quadratics, complex numbers, sequences, P&C, matrices & probability"),
  ],
  "arihant-play-with-graphs": [
    driveFileSection(1, "Play with Graphs — Amit M. Agarwal PDF", "Arihant · Direct Drive PDF", "1KNWSfA0NfiLCoPFV8aEnilJ4rtCXJYjz", "Direct PDF & 1-click download"),
  ],

  "arihant-pyq-book-archive": [
    driveFileSection(1, "Arihant PYQ — Physics Volume 1", "JEE Archive · Direct Drive", "1HhWHdGVksdxhRGyWmmo9yv1fXgaFMN8N", "Topicwise JEE Main & Adv Physics solved papers"),
    driveFileSection(2, "Arihant PYQ — Physics Volume 2", "JEE Archive · Direct Drive", "1cEBkhyHm0ZXqC6_j9XwzQOoktUAY78NS", "Topicwise JEE Main & Adv Physics solved papers"),
    driveFileSection(3, "Arihant PYQ — Chemistry Volume 1", "JEE Archive · Direct Drive", "1XGIli-0raE52Bl654H1gJXGoyBm3PZjQ", "Topicwise JEE Main & Adv Chemistry solved papers"),
    driveFileSection(4, "Arihant PYQ — Chemistry Volume 2", "JEE Archive · Direct Drive", "1BfNNW1m5wUSc5OkVYh7dmfndQOvYBE1Y", "Topicwise JEE Main & Adv Chemistry solved papers"),
    driveFileSection(5, "Arihant PYQ — Mathematics Volume 1", "JEE Archive · Direct Drive", "1oTisqlf-aVdHYV0cFKl1rqGG30iSFR-C", "Topicwise JEE Main & Adv Mathematics solved papers"),
    driveFileSection(6, "Arihant PYQ — Mathematics Volume 2", "JEE Archive · Direct Drive", "1QXQ3yK1I_MFdXI7qIUtW5FjXyRXaQ8KU", "Topicwise JEE Main & Adv Mathematics solved papers"),
  ],

  "arihant-jee-advanced-41-years": [
    driveFileSection(1, "41+ Years Physics — Part 1 PDF", "Arihant · Direct Drive", "1HhWHdGVksdxhRGyWmmo9yv1fXgaFMN8N", "Direct Drive PDF"),
    driveFileSection(2, "41+ Years Physics — Part 2 PDF", "Arihant · Direct Drive", "1cEBkhyHm0ZXqC6_j9XwzQOoktUAY78NS", "Direct Drive PDF"),
    driveFileSection(3, "41+ Years Chemistry — Part 1 PDF", "Arihant · Direct Drive", "1XGIli-0raE52Bl654H1gJXGoyBm3PZjQ", "Direct Drive PDF"),
    driveFileSection(4, "41+ Years Chemistry — Part 2 PDF", "Arihant · Direct Drive", "1BfNNW1m5wUSc5OkVYh7dmfndQOvYBE1Y", "Direct Drive PDF"),
    driveFileSection(5, "41+ Years Mathematics — Part 1 PDF", "Arihant · Direct Drive", "1oTisqlf-aVdHYV0cFKl1rqGG30iSFR-C", "Direct Drive PDF"),
    driveFileSection(6, "41+ Years Mathematics — Part 2 PDF", "Arihant · Direct Drive", "1QXQ3yK1I_MFdXI7qIUtW5FjXyRXaQ8KU", "Direct Drive PDF"),
  ],

  "mathongo-pyq-book-archive": [
    driveFileSection(1, "MathonGo JEE PYQ Book — Physics (Part 1)", "MathonGo · Direct Drive", "10R4QzrS50PXLJ5nkK1MA5mG7g6NdMT5i", "Chapterwise shift-sorted Physics PYQs"),
    driveFileSection(2, "MathonGo JEE PYQ Book — Physics (Part 2)", "MathonGo · Direct Drive", "17PzPLoUT7iWbfOs-12VLGFPLAj8uE1LN", "Chapterwise shift-sorted Physics PYQs"),
    driveFileSection(3, "MathonGo JEE PYQ Book — Chemistry (Part 1)", "MathonGo · Direct Drive", "1KBp4xAz406caoZMNmleuxSu8nUEO-hWt", "Chapterwise shift-sorted Chemistry PYQs"),
    driveFileSection(4, "MathonGo JEE PYQ Book — Chemistry (Part 2)", "MathonGo · Direct Drive", "1lXgyeGRchVJ0XI248hJV0fqfM7PYaraz", "Chapterwise shift-sorted Chemistry PYQs"),
    driveFileSection(5, "MathonGo JEE PYQ Book — Mathematics (Part 1)", "MathonGo · Direct Drive", "1JsTDzQ1ABGAGTUCnNRu06X6iXwzWqEqt", "Chapterwise shift-sorted Mathematics PYQs"),
    driveFileSection(6, "MathonGo JEE PYQ Book — Mathematics (Part 2)", "MathonGo · Direct Drive", "16Ep6LQwxtnGH0lZW8klSAXsbMTHMDM30", "Chapterwise shift-sorted Mathematics PYQs"),
  ],

  "disha-pyq-book-archive": [
    driveFileSection(1, "Disha Chapterwise JEE Main & Adv PYQ — Book 1", "Disha Publications · Direct Drive", "1VJlIHacVdoTHbjzDBjZxEaTW3NlydsQ-", "Direct Drive PDF"),
    driveFileSection(2, "Disha Chapterwise JEE Main & Adv PYQ — Book 2", "Disha Publications · Direct Drive", "1QDWyHFcF5AbM0JSCt3N8SXZVK_87RrUZ", "Direct Drive PDF"),
    archiveSection(3, "Disha PYQ Page on JEE Archive", "JEE Archive", "https://jeearchive.in/pyq/disha-pyq-book", null, "All Disha PYQ downloads on jearchive.in"),
  ],
  "disha-jee-main-chapterwise": [
    driveFileSection(1, "Disha Chapterwise JEE Main PYQs — Part 1", "Disha · Direct Drive", "1VJlIHacVdoTHbjzDBjZxEaTW3NlydsQ-", "Direct Drive PDF"),
    driveFileSection(2, "Disha Chapterwise JEE Main PYQs — Part 2", "Disha · Direct Drive", "1QDWyHFcF5AbM0JSCt3N8SXZVK_87RrUZ", "Direct Drive PDF"),
  ],

  "unacademy-pyq-book-archive": [
    driveFileSection(1, "Unacademy PYQ Compilation — Volume 1", "Unacademy · Direct Drive", "1t9Jerc1O8jtlFXDZpyp-Dz7-R-pU55t4", "Direct Drive PDF"),
    driveFileSection(2, "Unacademy PYQ Compilation — Volume 2", "Unacademy · Direct Drive", "1g9ZVK3iLHtdi3qZgTvfgE8C6IuYc5LnG", "Direct Drive PDF"),
    driveFileSection(3, "Unacademy PYQ Compilation — Volume 3", "Unacademy · Direct Drive", "1oDRLLBI_mfivIkUJRkxIffj5PXdZ4Y9N", "Direct Drive PDF"),
    driveFileSection(4, "Unacademy PYQ Compilation — Volume 4", "Unacademy · Direct Drive", "1ZLSu7cwldu92rRInwIqIMRRU05NoTXmk", "Direct Drive PDF"),
    driveFileSection(5, "Unacademy PYQ Compilation — Volume 5", "Unacademy · Direct Drive", "1kZQhxl3nk3h__eGAONdUgteAEjO9MOXz", "Direct Drive PDF"),
  ],

  "jee-main-2002-2025-chapterwise": [
    archiveSection(1, "JEE Main Chapterwise PYQs (2002–2025)", "JEE Archive · Chapterwise", "https://jeearchive.in/pyq/jee-mains-chapterwise-pyq", null, "Chapterwise PDF packs on jearchive.in"),
    archiveSection(2, "JEE Main 2026 January Attempt Shift Papers", "JEE Archive · 2026", "https://jeearchive.in/pyq/jee-mains/2026-jan", null, "All 2026 Jan session shift papers & keys"),
    archiveSection(3, "JEE Main 2026 April Attempt Shift Papers", "JEE Archive · 2026", "https://jeearchive.in/pyq/jee-mains/2026-april", null, "All 2026 April session shift papers & keys"),
    archiveSection(4, "Interactive Online Shift Mock Simulator", "JEE Archive · Mocks", "https://jeearchive.in/mocks", null, "Attempt 2024–2026 shift papers interactively"),
    driveFileSection(5, "MathonGo JEE Main Physics PYQ Book", "Direct Drive PDF", "10R4QzrS50PXLJ5nkK1MA5mG7g6NdMT5i", "Direct chapterwise PDF"),
    driveFileSection(6, "MathonGo JEE Main Chemistry PYQ Book", "Direct Drive PDF", "1KBp4xAz406caoZMNmleuxSu8nUEO-hWt", "Direct chapterwise PDF"),
    driveFileSection(7, "MathonGo JEE Main Mathematics PYQ Book", "Direct Drive PDF", "1JsTDzQ1ABGAGTUCnNRu06X6iXwzWqEqt", "Direct chapterwise PDF"),
  ],

  "jee-advanced-1978-2025-chapterwise": [
    archiveSection(1, "IIT-JEE / JEE Advanced Archive (1978–2025)", "JEE Archive Hub", "https://jeearchive.in/pyq/jee-advanced-pyq", null, "Yearwise & chapterwise IIT-JEE papers"),
    archiveSection(2, "Official IIT JEE (Advanced) Archive Portal", "jeeadv.ac.in", "https://jeeadv.ac.in/archive.html", null, "Official organizing institute archive"),
    archiveSection(3, "JEE Advanced 2025 Papers 1 & 2", "JEE Archive · 2025", "https://jeearchive.in/pyq/jee-advanced/2025", null, "Official Paper 1 & 2 with answer keys"),
    archiveSection(4, "JEE Advanced 2024 Papers 1 & 2", "JEE Archive · 2024", "https://jeearchive.in/pyq/jee-advanced/2024", null, "Official Paper 1 & 2 with answer keys"),
    archiveSection(5, "JEE Advanced 2023 Papers 1 & 2", "JEE Archive · 2023", "https://jeearchive.in/pyq/jee-advanced/2023", null, "Official Paper 1 & 2 with answer keys"),
    archiveSection(6, "JEE Advanced 2022–2015 Full Papers Index", "JEE Archive · Decade Pack", "https://jeearchive.in/pyq/jee-advanced/2022", null, "Complete 2015–2022 Papers & solutions"),
  ],

  "jee-advanced-official": [
    archiveSection(1, "Official JEE (Advanced) Question Paper Archive", "jeeadv.ac.in", "https://jeeadv.ac.in/archive.html", null, "Official IIT archive since 2007"),
    archiveSection(2, "JEE Archive Mirror — Advanced 2025 Papers", "JEE Archive", "https://jeearchive.in/pyq/jee-advanced/2025", null, "Fast mirror on jearchive.in"),
    archiveSection(3, "JEE Archive Mirror — Advanced 2024 Papers", "JEE Archive", "https://jeearchive.in/pyq/jee-advanced/2024", null, "Fast mirror on jearchive.in"),
  ],

  "jee-advanced-official-archive": [
    archiveSection(1, "Official JEE (Advanced) Question Paper Archive", "jeeadv.ac.in", "https://jeeadv.ac.in/archive.html", null, "Official IIT archive since 2007"),
    archiveSection(2, "JEE Archive Complete IIT-JEE Index", "JEE Archive", "https://jeearchive.in/pyq/jee-advanced-pyq", null, "Chapterwise & yearwise mirror"),
  ],

  "narayana-jee-test-series": [
    driveFolderSection(1, "Narayana JEE Test Series — Folder 1", "Narayana · Direct Drive", "1wB6LoAQcSyrlU_qMi-1KXNm8QPdjmwht", "Full Grand Tests & GTA papers"),
    driveFolderSection(2, "Narayana JEE Test Series — Folder 2", "Narayana · Direct Drive", "1Wlq_XncPFd2jc6M6-B4ayrqWfMue8Kuu", "Part Tests & Cumulative papers"),
    driveFolderSection(3, "Narayana JEE Test Series — Folder 3", "Narayana · Direct Drive", "1Wbq4_YY9--AZJb_g6vja3Mgt6xrEjrIJ", "Weekend & Mains Revision papers"),
    driveFolderSection(4, "Narayana JEE Test Series — Folder 4", "Narayana · Direct Drive", "15Odk5xuFc2ewEEUqsJr1yPJyD57d3JwS", "Advanced Pattern Test Papers"),
    driveFolderSection(5, "Narayana JEE Test Series — Folder 5", "Narayana · Direct Drive", "1WZbS4DHBqxijbJgQeYPhW8qo9_PvtOVl", "All-India Mock Series & Keys"),
  ],

  "sri-chaitanya-jee-test-series": [
    driveFolderSection(1, "Sri Chaitanya JEE Test Series — Bundle 1", "Sri Chaitanya · Direct Drive", "15VDRRpuWZ8_qbNemKm_il78N0jrj4l8s", "Grand Tests & Ranker Series"),
    driveFolderSection(2, "Sri Chaitanya JEE Test Series — Bundle 2", "Sri Chaitanya · Direct Drive", "1GT3SMcR6YAmKYndte2bGTjbDSAhSDS6q", "Chapter & Cumulative Test Papers"),
  ],

  "pw-rankers-aits-test-series": [
    driveFolderSection(1, "PW NEET Complete Test Series Folder", "Physics Wallah · Direct Drive", "1iLxvNB-g0-wv0EtpvDO4SElRiK0WL_Bh", "Full AITS & Yakeen test archive"),
    driveFileSection(2, "PW Rankers Test Series — Paper Set 1", "PW NEET · Direct Drive PDF", "1gqme04G_qQ2s2OcB0iR2zAeW6VXztWf3", "Direct test paper PDF"),
    driveFileSection(3, "PW Rankers Test Series — Paper Set 2", "PW NEET · Direct Drive PDF", "1DKphrp9259lqFL7ZeExRfhCJEOq-LhWe", "Direct test paper PDF"),
  ],

  "neet-archive-biology-notes": [
    driveFolderSection(1, "NEET Biology Notes — Set 1 (Class XI Botany & Zoology)", "NEET Archive · Drive", "1nORDExMDzsjdpMNmd3bb3Mi6foVZuqfd", "Direct NCERT Biology notes folder"),
    driveFolderSection(2, "NEET Biology Notes — Set 2 (Class XII Genetics & Biotech)", "NEET Archive · Drive", "1skhabfQ99PqoXfVZuwB22vhl5KFmK8HV", "Direct NCERT Biology notes folder"),
    driveFolderSection(3, "NEET Biology Notes — Set 3 (Human Physiology & Ecology)", "NEET Archive · Drive", "1EINYH6upbpCzTFFjCYEnJChzZ7nvqQ6e", "Direct NCERT Biology notes folder"),
    driveFolderSection(4, "NEET Biology Diagrams & Flowcharts", "NEET Archive · Drive", "17v-HP6ki7X_jcUrMVJEHUwPbmb1HQblm", "Annotated NCERT diagram sheets"),
    driveFolderSection(5, "NEET PCB Quick Short Notes Compendium", "NEET Archive · Drive", "1JlmbGcp0rp0FTk5ayQAxciGdAzzZwvlV", "One-page revision sheets"),
  ],

  "neet-archive-chemistry-notes": [
    driveFolderSection(1, "NEET Chemistry Notes — Physical, Inorganic & Organic", "NEET Archive · Drive", "1ZmOkhavGHWnagZn-i81wA4xBtcWv1zZO", "Complete NCERT Chemistry notes"),
    driveFolderSection(2, "NEET Chemistry — Named Reactions & Mechanisms", "NEET Archive · Drive", "1HLJOT3Q6gQ6Q-oqxQW9rUA3ahaSRGiVD", "Quick reagent & exception charts"),
  ],

  "neet-archive-physics-notes": [
    driveFolderSection(1, "NEET Physics Notes — Mechanics & Waves", "NEET Archive · Drive", "16fUessIuplN3s532wvpZyTeYnBQ5OkZD", "Class XI Physics chapter notes"),
    driveFolderSection(2, "NEET Physics Notes — Thermal & Properties of Matter", "NEET Archive · Drive", "1SgEVJbazgiPrRvfXQXktutLhVy8ruL62", "Heat, KTG & Thermodynamics"),
    driveFolderSection(3, "NEET Physics Notes — Electrostatics & Current", "NEET Archive · Drive", "18LlrucQXUVEw6MkFjJMG1HQtoceZOiUR", "Class XII Electrodynamics"),
    driveFolderSection(4, "NEET Physics Notes — Magnetism, EMI & AC", "NEET Archive · Drive", "1XeQCXdHzLZjskmg7reMZcUFk0iSK2FAq", "Magnetism & Circuits"),
    driveFolderSection(5, "NEET Physics Notes — Optics & Modern Physics", "NEET Archive · Drive", "1HFeeR_JYQPWXLpI15mUPQEs3AQ88Burg", "Ray/Wave Optics, Atoms & Semiconductors"),
  ],

  "dinesh-objective-biology-neet-archive": [
    driveFileSection(1, "Dinesh Objective Biology — Volume 1", "NEET · Direct Drive PDF", "18asYNNbtnAmdFDeenm1VGQSIqSBDbBMg", "Direct Drive PDF"),
    driveFileSection(2, "Dinesh Objective Biology — Volume 2", "NEET · Direct Drive PDF", "1IBgj-WklAFZm5sv4WUWrj5aCuERKnqzd", "Direct Drive PDF"),
  ],
  "dinesh-objective-biology-neet": [
    driveFileSection(1, "Dinesh Objective Biology — Volume 1", "NEET · Direct Drive PDF", "18asYNNbtnAmdFDeenm1VGQSIqSBDbBMg", "Direct Drive PDF"),
    driveFileSection(2, "Dinesh Objective Biology — Volume 2", "NEET · Direct Drive PDF", "1IBgj-WklAFZm5sv4WUWrj5aCuERKnqzd", "Direct Drive PDF"),
  ],
  "arihant-master-ncert-biology-archive": [
    driveFileSection(1, "Master the NCERT Biology — Volume 1 (Class XI)", "Arihant · Direct Drive", "1UgUbSIXmE7OvCmTAlZuUGFrtXpyLd_E5", "Line-by-line NCERT MCQs"),
    driveFileSection(2, "Master the NCERT Biology — Volume 2 (Class XII)", "Arihant · Direct Drive", "1m3UlSjDIbewUPeiTkGb3GPJw2iVjuyOD", "Line-by-line NCERT MCQs"),
  ],
  "ncert-biology-exemplar-neet-archive": [
    driveFolderSection(1, "NCERT Exemplar Biology — Class XI Folder", "NEET Archive · Drive", "1CE4ve9ggyJtN9P5OIYJKfci2egP6pcur", "Official NCERT Exemplar chapters + solutions"),
    driveFolderSection(2, "NCERT Exemplar Biology — Class XII Folder", "NEET Archive · Drive", "1toKeD0YRNiKItX8ahyP_F9vvacDFppSl", "Official NCERT Exemplar chapters + solutions"),
  ],
  "dc-pandey-objective-neet-archive": [
    driveFileSection(1, "D.C. Pandey Objective Physics for NEET — Volume 1", "Arihant · Direct Drive PDF", "1V1GuslY2EswiwdUds-jw2kp7YWjk8uPm", "Class XI mechanics, thermal & waves"),
    driveFileSection(2, "D.C. Pandey Objective Physics for NEET — Volume 2", "Arihant · Direct Drive PDF", "1zsZE0kDqb9DbPAUTlpah13G9RkFpGIxt", "Class XII electrodynamics, optics & modern physics"),
  ],
  "dc-pandey-objective-neet-physics": [
    driveFileSection(1, "D.C. Pandey Objective Physics for NEET — Volume 1", "Arihant · Direct Drive PDF", "1V1GuslY2EswiwdUds-jw2kp7YWjk8uPm", "Class XI mechanics, thermal & waves"),
    driveFileSection(2, "D.C. Pandey Objective Physics for NEET — Volume 2", "Arihant · Direct Drive PDF", "1zsZE0kDqb9DbPAUTlpah13G9RkFpGIxt", "Class XII electrodynamics, optics & modern physics"),
  ],
  "objective-sl-arora-neet-archive": [
    driveFileSection(1, "Objective Physics by S.L. Arora — Volume 1", "NEET · Direct Drive PDF", "1eI4EAdbcQKAjzKSUsRzWvH2WVrnjUm0c", "Direct Drive PDF"),
    driveFileSection(2, "Objective Physics by S.L. Arora — Volume 2", "NEET · Direct Drive PDF", "14U3qAP76ZtVA88WnmvqpxVHLCd4w_g6a", "Direct Drive PDF"),
  ],
  "disha-ace-physics-neet-archive": [
    driveFileSection(1, "Disha Objective NCERT Xtract / Ace Physics — Vol 1", "Disha · Direct Drive", "1OF7I-aomtMbg9dodes-rwkwoZc7q5Xnz", "Direct Drive PDF"),
    driveFileSection(2, "Disha Objective NCERT Xtract / Ace Physics — Vol 2", "Disha · Direct Drive", "1y2qKfuL8cFM9-SypVyN1d0N7UG6s2Waj", "Direct Drive PDF"),
  ],
  "arihant-master-ncert-physics-archive": [
    driveFileSection(1, "Master the NCERT Physics — Class XI", "Arihant · Direct Drive", "1krRjKiu5gVPiCYuJolos-lr3rAZk0tU3", "Direct Drive PDF"),
    driveFileSection(2, "Master the NCERT Physics — Class XII", "Arihant · Direct Drive", "1QKhkhhQL5fSFJhzAmredPqve9KdYH8rz", "Direct Drive PDF"),
  ],
  "ncert-physics-exemplar-neet-archive": [
    driveFolderSection(1, "NCERT Exemplar Physics — Class XI Folder", "NEET Archive · Drive", "1l9gML2_dxJTtlMKbD4wb-L9y-LV32tRh", "Official Exemplar problems & answers"),
    driveFolderSection(2, "NCERT Exemplar Physics — Class XII Folder", "NEET Archive · Drive", "1w2lxZ0QeCe6HmmFqnhacwABpnN1wRzk5", "Official Exemplar problems & answers"),
  ],
  "arihant-master-ncert-chemistry-archive": [
    driveFileSection(1, "Master the NCERT Chemistry — Class XI", "Arihant · Direct Drive", "17xSjMfAckUcGzL63fUU000hg5UmdeMxy", "Direct Drive PDF"),
    driveFileSection(2, "Master the NCERT Chemistry — Class XII", "Arihant · Direct Drive", "1fHxtW0AoZG5545POL1llXg8V39idEJBQ", "Direct Drive PDF"),
  ],
  "ncert-chemistry-exemplar-neet-archive": [
    driveFolderSection(1, "NCERT Exemplar Chemistry — Class XI Folder", "NEET Archive · Drive", "1w0LlFCGR9WDSR4di6ljd0oNv5832ysZB", "Official Exemplar problems & answers"),
    driveFolderSection(2, "NCERT Exemplar Chemistry — Class XII Folder", "NEET Archive · Drive", "1Xr--VZBDb-6Kh8MmYrai-l0dgKy_94Wu", "Official Exemplar problems & answers"),
  ],
  "objective-chemistry-neet-archive": [
    driveFileSection(1, "Objective Chemistry for NEET — Volume 1", "NEET Archive · Drive", "1Izxlux0HZ6r7C9lUuFUK33hiwmjWWup1", "Physical & Inorganic NCERT-aligned MCQs"),
    driveFileSection(2, "Objective Chemistry for NEET — Volume 2", "NEET Archive · Drive", "1aMtvN77n3uODnZW9YrHSxafKaYXwFq9H", "Organic & Class XII MCQs"),
  ],
  ...expandedLibraryIndexes,
};

// Map NCERT book IDs to their curriculum course fallback if needed, and synthesize indexes for every other book
export function getBookIndex(book) {
  if (!book) return [];

  if (BOOK_INDEXES[book.id]) {
    return BOOK_INDEXES[book.id];
  }

  // Handle Humanities Economics duplicates
  if (book.id === "ncert-humanities-economics-11") return BOOK_INDEXES["ncert-economics-11"];
  if (book.id === "ncert-humanities-economics-12") return BOOK_INDEXES["ncert-economics-12"];

  const entries = [];
  let idx = 1;

  // If the book has direct URLs or Google Drive / Internet Archive embeds, list them first
  if (book.directDriveUrl) {
    entries.push(
      archiveSection(
        idx++,
        `${book.title} — Direct Google Drive Repository`,
        "Direct Access (Max 2 Clicks)",
        book.directDriveUrl,
        toDriveEmbedUrl(book.directDriveUrl),
        "View folder or PDF directly inside Study Shelf",
      ),
    );
  }

  if (book.href) {
    const driveEmbed = toDriveEmbedUrl(book.href);
    const archiveEmbed = toArchiveEmbedUrl(book.href);
    if (driveEmbed || archiveEmbed || book.href.endsWith(".pdf")) {
      entries.push(
        archiveSection(
          idx++,
          `${book.title} — Full Document / Reader`,
          book.publisher || "Source",
          book.href,
          driveEmbed || archiveEmbed,
          "Opens directly inside Study Shelf",
        ),
      );
    }
  }

  // Match syllabus chapters from curriculum.js based on subject & class
  const subjects = book.subjects || [book.subject];
  const wantsXI = /XI|\b11\b|foundation|all/i.test(book.level || "") || !/XII|\b12\b/i.test(book.level || "");
  const wantsXII = /XII|\b12\b|foundation|all/i.test(book.level || "") || !/XI|\b11\b/i.test(book.level || "");

  const matchingCourses = courses.filter((c) => {
    const matchSub = subjects.some((s) => s.toLowerCase() === c.subject.toLowerCase());
    const matchGrade = (c.grade === "XI" && wantsXI) || (c.grade === "XII" && wantsXII);
    return matchSub && matchGrade;
  });

  const seenChapters = new Set();
  for (const course of matchingCourses) {
    for (const unit of course.units) {
      const key = `${course.grade}-${course.subject}-${unit.chapter}`;
      if (seenChapters.has(key)) continue;
      seenChapters.add(key);
      entries.push(
        archiveSection(
          idx++,
          unit.chapter,
          `Class ${course.grade} · ${course.subject}`,
          book.directDriveUrl || book.href,
          toDriveEmbedUrl(book.directDriveUrl || book.href) || toArchiveEmbedUrl(book.href),
          `${book.publisher} · ${unit.title}`,
        ),
      );
    }
  }

  // Fallback if still empty
  if (entries.length === 0 && book.href) {
    entries.push(
      archiveSection(
        1,
        `Open ${book.title}`,
        book.publisher || "Primary Source",
        book.href,
        toDriveEmbedUrl(book.href) || toArchiveEmbedUrl(book.href),
        book.description,
      ),
    );
  }

  return entries;
}
