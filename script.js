/**
 * CV Information Extractor — script.js
 * =====================================================
 * Vanilla JavaScript NLP Parser for structured CV data
 * extraction, skill matching, and UI rendering.
 *
 * Sections:
 *   1. Sample CV Data
 *   2. Utility Helpers
 *   3. CV Parser Engine
 *   4. Skill Matching Engine
 *   5. UI Renderer
 *   6. JSON Output Handler
 *   7. Event Listeners & Bootstrap
 * =====================================================
 */

'use strict';

/* ============================================================
   1. SAMPLE CV DATA
   Two realistic Indonesian candidate CVs for quick simulation
   ============================================================ */
const SAMPLE_CVS = {
  cv1: `Reza Firmansyah
Email: reza.firmansyah@gmail.com
Phone: +62 812-3456-7890
Location: Jakarta Selatan, Indonesia
LinkedIn: linkedin.com/in/rezafirmansyah

RINGKASAN PROFIL
Data Engineer dengan 5 tahun pengalaman dalam membangun pipeline data end-to-end di industri fintech. Berpengalaman dalam merancang arsitektur data warehouse, mengoptimalkan query SQL, serta mengotomatisasi proses ETL menggunakan Python dan Apache Spark. Passionate dalam mengolah data besar menjadi insight bisnis yang actionable.

PENDIDIKAN
S1 Teknik Informatika — Universitas Indonesia, Depok
Lulus: 2019 | IPK: 3.72 / 4.00

PENGALAMAN KERJA

Data Engineer Senior — PT Gojek Indonesia, Jakarta
Jan 2022 – Sekarang
- Membangun dan memelihara pipeline data real-time menggunakan Apache Kafka dan Apache Spark
- Merancang skema data warehouse di Google BigQuery untuk mendukung 50+ dashboard analitik
- Memimpin migrasi infrastruktur data dari on-premise ke GCP, menghemat biaya operasional 35%

Data Engineer — PT Tokopedia, Jakarta
Mar 2019 – Des 2021
- Mengembangkan proses ETL otomatis dengan Python dan Airflow untuk 20+ sumber data
- Mengoptimalkan query BigQuery yang mengurangi waktu eksekusi rata-rata dari 8 menit ke 45 detik
- Berkolaborasi dengan tim Data Science untuk menyiapkan feature store bagi model ML produksi

HARD SKILLS
Python, SQL, Apache Spark, Apache Kafka, Apache Airflow, Google BigQuery, dbt, Terraform, Docker, Git, Pandas, PySpark, Data Modeling, ETL/ELT Pipeline

SERTIFIKASI
- Google Professional Data Engineer (2023)
- AWS Certified Solutions Architect – Associate (2022)
- Databricks Certified Associate Developer for Apache Spark (2021)
`,

  cv2: `Siti Nuraini, S.Kom
Email: siti.nuraini@outlook.com
No. Telepon: 0878-9012-3456
Domisili: Bandung, Jawa Barat
LinkedIn: linkedin.com/in/sitinuraini-dev

PROFIL SINGKAT
Full Stack Developer berpengalaman 3 tahun dengan fokus pada pengembangan aplikasi web skala enterprise menggunakan React.js dan Node.js. Memiliki keahlian dalam desain UI/UX yang berorientasi pengguna, integrasi REST API, serta pengelolaan database PostgreSQL. Aktif berkontribusi di komunitas open-source dan memiliki passion dalam clean code architecture.

PENDIDIKAN TERAKHIR
Sarjana Komputer (S.Kom) — Institut Teknologi Bandung (ITB)
Tahun Lulus: 2021 | GPA: 3.85/4.00
Skripsi: "Implementasi Progressive Web App untuk Sistem Manajemen Inventori UMKM"

RIWAYAT PEKERJAAN

Full Stack Developer — PT Ruangguru, Bandung
Agustus 2022 – Sekarang
- Mengembangkan fitur modul belajar interaktif menggunakan React.js, Redux, dan TypeScript
- Membangun microservice backend dengan Node.js dan Express, terintegrasikan dengan 5 layanan eksternal
- Menulis unit test dan integration test dengan Jest, mencapai code coverage 85%

Junior Web Developer — CV Digitalin Aja, Bandung
Juli 2021 – Juli 2022
- Membangun landing page dan website company profile menggunakan HTML, CSS, JavaScript, dan PHP
- Mengelola database MySQL dan mengintegrasikan sistem dengan REST API pihak ketiga
- Aktif dalam sesi code review mingguan dan refactoring legacy codebase

KEAHLIAN TEKNIS
React.js, Node.js, TypeScript, JavaScript, HTML5, CSS3, Tailwind CSS, PostgreSQL, MySQL, REST API, Git, Docker, Jest, Redux, Next.js, Figma

SERTIFIKASI DAN PENGHARGAAN
- Meta Front-End Developer Professional Certificate (Coursera, 2023)
- Hacktoberfest 2022 & 2023 Contributor
- Juara 2 Hackathon Nasional Digital Talent Scholarship 2022
`
};

/* ============================================================
   2. UTILITY HELPERS
   ============================================================ */

/**
 * Returns the first regex match (group 1 or full match) from a string,
 * or null if not found.
 * @param {string} text  - The input CV text
 * @param {RegExp} regex - The pattern to test
 * @returns {string|null}
 */
function regexFind(text, regex) {
  const match = text.match(regex);
  if (!match) return null;
  return (match[1] !== undefined ? match[1] : match[0]).trim();
}

/**
 * Returns all matches for a regex with the global flag.
 * @param {string} text
 * @param {RegExp} regex - Must have global flag
 * @returns {string[]}
 */
function regexFindAll(text, regex) {
  return [...text.matchAll(regex)].map(m => (m[1] || m[0]).trim()).filter(Boolean);
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates initials (up to 2 chars) from a full name string.
 * @param {string} name
 * @returns {string}
 */
function getInitials(name) {
  if (!name || name === 'Tidak tercantum') return '?';
  const parts = name.replace(/[^a-zA-Z\s]/g, '').trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Displays a temporary toast notification.
 * @param {string} message
 * @param {'success'|'error'|''} type
 */
function showToast(message, type = '') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast${type ? ' toast-' + type : ''}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity .3s';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

/* ============================================================
   3. CV PARSER ENGINE
   Extracts structured fields from raw CV text using regex and
   heuristic section parsing.
   ============================================================ */

/**
 * Master parser — coordinates all field extractions.
 * @param {string} rawText - The raw pasted CV text
 * @returns {Object} - Structured candidate data object
 */
function parseCV(rawText) {
  const text = rawText.trim();

  return {
    namaLengkap:   extractName(text),
    email:         extractEmail(text),
    telepon:       extractPhone(text),
    lokasi:        extractLocation(text),
    linkedin:      extractLinkedIn(text),
    ringkasanProfil: extractSummary(text),
    pendidikanTerakhir: extractEducation(text),
    pengalamanKerja: extractExperience(text),
    hardSkills:    extractSkills(text),
    sertifikasi:   extractCertifications(text),
  };
}

/**
 * Extracts full name: assumes it appears on the first non-empty line
 * of the CV, cleaned of trailing degrees/titles on the same line.
 */
function extractName(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (!lines.length) return 'Tidak tercantum';

  // The name is typically the very first line
  let nameLine = lines[0];

  // Remove common Indonesian post-nominal degrees if on same line
  nameLine = nameLine.replace(/,?\s*(S\.Kom|S\.T|S\.E|S\.Si|M\.T|M\.Sc|M\.B\.A|Ph\.D|Dr\.|Ir\.)\.?/gi, '').trim();

  // Reject if it looks like a section header or a label
  if (/^(cv|curriculum|resume|profil|biodata|data diri)/i.test(nameLine)) return 'Tidak tercantum';

  // A plausible name: 2–5 words, mostly letters, length <= 60
  if (/^[A-Za-z\s.'-]{3,60}$/.test(nameLine) && nameLine.split(' ').length <= 6) {
    return nameLine;
  }
  return 'Tidak tercantum';
}

/**
 * Extracts email address using RFC-lite regex.
 */
function extractEmail(text) {
  return regexFind(text, /\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/) || 'Tidak tercantum';
}

/**
 * Extracts Indonesian phone numbers (various formats).
 */
function extractPhone(text) {
  return regexFind(
    text,
    /(?:Phone|Telepon|HP|No\.?\s*(?:Telepon|HP|WA|Wa)?)\s*[:\-]?\s*((?:\+62|62|0)[\d\s\-().]{8,17})/i
  ) || regexFind(text, /\b((?:\+62|62|0)[2-9][\d\s\-().]{7,16})\b/) || 'Tidak tercantum';
}

/**
 * Extracts city/location from "Location:", "Lokasi:", "Domisili:" labels,
 * or falls back to common Indonesian city names.
 */
function extractLocation(text) {
  const labeled = regexFind(
    text,
    /(?:Location|Lokasi|Domisili|Alamat|Kota)\s*[:\-]\s*([^\n]+)/i
  );
  if (labeled) return labeled.trim();

  // Fallback: common Indonesian cities
  const cityMatch = text.match(
    /\b(Jakarta(?:\s+\w+)?|Bandung|Surabaya|Medan|Yogyakarta|Semarang|Makassar|Bali|Depok|Bekasi|Tangerang|Bogor)\b/i
  );
  return cityMatch ? cityMatch[1] : 'Tidak tercantum';
}

/**
 * Extracts LinkedIn profile URL.
 */
function extractLinkedIn(text) {
  return regexFind(
    text,
    /(?:linkedin\.com\/in\/)([\w\-]+)/i,
  );
}

/**
 * Extracts profile summary section between known section headers.
 * Looks for text after "Ringkasan", "Profil", "Tentang Saya", "Summary", etc.
 */
function extractSummary(text) {
  const headerPattern = /(?:RINGKASAN\s*PROFIL|PROFIL\s*SINGKAT|ABOUT\s*ME|TENTANG\s*SAYA|SUMMARY|OBJECTIVE|PROFIL)\s*\n([\s\S]+?)(?=\n[A-Z\s]{4,}\n|\n\n[A-Z][A-Z\s]{3,}\n|$)/i;
  const match = text.match(headerPattern);
  if (match) {
    const summary = match[1].trim();
    // Keep only lines that look like prose (not bullets/labels)
    const proselines = summary.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 20 && !/^[-•*]\s/.test(l));
    if (proselines.length) return proselines.join(' ');
  }
  return 'Tidak tercantum';
}

/**
 * Extracts education section: looks for "Pendidikan", "Education", etc.
 * Returns the first education entry as a string.
 */
function extractEducation(text) {
  const sectionMatch = text.match(
    /(?:PENDIDIKAN(?:\s+TERAKHIR)?|EDUCATION(?:\s+BACKGROUND)?)\s*\n([\s\S]+?)(?=\n[A-Z\s]{4,}\n|\n\n[A-Z][A-Z\s]{3,}\n|$)/i
  );
  if (!sectionMatch) return 'Tidak tercantum';

  const block = sectionMatch[1].trim();
  // Take first 3 non-empty lines as the education summary
  const lines = block.split('\n')
    .map(l => l.replace(/^[-•*]\s*/, '').trim())
    .filter(l => l.length > 2);

  return lines.slice(0, 3).join(' | ') || 'Tidak tercantum';
}

/**
 * Extracts work experience entries from the experience section.
 * Returns an array of { role, company, period, description } objects.
 */
function extractExperience(text) {
  const sectionMatch = text.match(
    /(?:PENGALAMAN\s*(?:KERJA)?|RIWAYAT\s*PEKERJAAN|WORK\s*EXPERIENCE|EXPERIENCE)\s*\n([\s\S]+?)(?=\n(?:HARD\s*SKILLS?|SKILLS?|KEAHLIAN|SERTIFIKASI|CERTIFI|PENDIDIKAN|EDUCATION|$))/i
  );
  if (!sectionMatch) return [];

  const block = sectionMatch[1];
  const entries = [];

  // Each entry starts with a line matching "Role — Company, Location" followed by a date range
  const entryPattern = /(.+?)\s*[—\-–]\s*(.+?)\n([\w\s]+[\d]{4}\s*[–\-]\s*[\w\s]+[\d]{4}|[\w\s]+[\d]{4}\s*[–\-]\s*Sekarang|[\w\s]+[\d]{4}\s*[–\-]\s*Present)\n([\s\S]+?)(?=\n\n|\n[A-Z][a-zA-Z\s]+—|$)/gi;

  let match;
  while ((match = entryPattern.exec(block)) !== null) {
    const descLines = match[4].trim().split('\n')
      .map(l => l.replace(/^[-•*]\s*/, '').trim())
      .filter(l => l.length > 5);

    entries.push({
      jabatan:     match[1].trim(),
      perusahaan:  match[2].trim(),
      periode:     match[3].trim(),
      deskripsi:   descLines.slice(0, 3).join(' '),
    });
  }

  // Fallback: simpler block split if regex found no matches
  if (!entries.length) {
    const blocks = block.split(/\n\n+/).filter(b => b.trim().length > 10);
    blocks.forEach(b => {
      const lines = b.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length >= 2) {
        const headerLine = lines[0];
        const parts = headerLine.split(/[—\-–]/);
        entries.push({
          jabatan:    parts[0]?.trim() || headerLine,
          perusahaan: parts[1]?.trim() || 'Tidak tercantum',
          periode:    lines[1] || '',
          deskripsi:  lines.slice(2, 5).join(' '),
        });
      }
    });
  }

  return entries;
}

/**
 * Extracts hard skills list from the skills section.
 * Returns an array of individual skill strings.
 */
function extractSkills(text) {
  const sectionMatch = text.match(
    /(?:HARD\s*SKILLS?|SKILLS?|KEAHLIAN\s*(?:TEKNIS)?|TECHNICAL\s*SKILLS?)\s*\n([\s\S]+?)(?=\n[A-Z\s]{4,}\n|\n\n[A-Z][A-Z\s]{3,}\n|SERTIFI|CERTIFI|$)/i
  );
  if (!sectionMatch) return [];

  const block = sectionMatch[1].trim();
  // Split on comma, pipe, bullet, or newline
  const raw = block.replace(/^[-•*]\s*/gm, '').split(/[,|•\n]+/);
  return raw
    .map(s => s.trim())
    .filter(s => s.length > 1 && s.length < 60 && !/^\d+$/.test(s));
}

/**
 * Extracts certifications list from the certifications section.
 * Returns an array of certification strings.
 */
function extractCertifications(text) {
  const sectionMatch = text.match(
    /(?:SERTIFIKASI(?:\s*DAN\s*PENGHARGAAN)?|CERTIFICATIONS?|CERTIFICATES?)\s*\n([\s\S]+?)(?=\n[A-Z\s]{4,}\n|\n\n[A-Z][A-Z\s]{3,}\n|$)/i
  );
  if (!sectionMatch) return [];

  const block = sectionMatch[1].trim();
  const lines = block.split('\n')
    .map(l => l.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter(l => l.length > 5);

  return lines;
}

/* ============================================================
   4. SKILL MATCHING ENGINE
   Compares extracted CV skills against user-provided job keywords
   and returns a match score + matched/unmatched arrays.
   ============================================================ */

/**
 * Tokenizes a comma/semicolon separated keyword string into an array.
 * @param {string} keywordsStr
 * @returns {string[]}
 */
function tokenizeKeywords(keywordsStr) {
  return keywordsStr
    .split(/[,;]+/)
    .map(k => k.trim().toLowerCase())
    .filter(k => k.length > 0);
}

/**
 * Computes match between CV skills and job keywords.
 * Uses case-insensitive substring matching for flexibility.
 *
 * @param {string[]} cvSkills      - Extracted skill array from CV
 * @param {string[]} jobKeywords   - Keywords from job target input
 * @returns {{ score: number, matched: string[], unmatched: string[] }}
 */
function computeSkillMatch(cvSkills, jobKeywords) {
  if (!jobKeywords.length) return { score: null, matched: [], unmatched: [] };

  const cvSkillsLower = cvSkills.map(s => s.toLowerCase());
  const matched   = [];
  const unmatched = [];

  jobKeywords.forEach(kw => {
    const isMatch = cvSkillsLower.some(skill =>
      skill.includes(kw) || kw.includes(skill)
    );
    if (isMatch) matched.push(kw);
    else unmatched.push(kw);
  });

  const score = Math.round((matched.length / jobKeywords.length) * 100);
  return { score, matched, unmatched };
}

/**
 * Returns a human-readable description and color for a given match score.
 * @param {number} score - 0 to 100
 * @returns {{ label: string, color: string }}
 */
function scoreCategory(score) {
  if (score >= 80) return { label: 'Sangat Cocok — Kandidat sangat memenuhi persyaratan posisi.',     color: '#24A148' };
  if (score >= 60) return { label: 'Cukup Cocok — Sebagian besar skill relevan ditemukan.',           color: '#0F62FE' };
  if (score >= 40) return { label: 'Sebagian Cocok — Beberapa skill kunci perlu dikembangkan.',       color: '#E9A825' };
  return                   { label: 'Kurang Cocok — Banyak skill yang dibutuhkan tidak tercantum.',   color: '#DA1E28' };
}

/* ============================================================
   5. UI RENDERER
   Functions that read parsed data and update the DOM.
   ============================================================ */

/**
 * Main render dispatcher — called after parsing is complete.
 * @param {Object} data     - Parsed candidate data
 * @param {Object} matchResult - Skill match result
 */
function renderResults(data, matchResult) {
  renderIdentity(data);
  renderScoreCard(matchResult, data.hardSkills);
  renderSummary(data.ringkasanProfil);
  renderEducation(data.pendidikanTerakhir);
  renderSkillBadges(data.hardSkills, matchResult.matched);
  renderCertifications(data.sertifikasi);
  renderExperienceTimeline(data.pengalamanKerja);
  renderJsonOutput(data, matchResult);
}

/**
 * Renders the candidate identity block (avatar initials, name, contacts).
 */
function renderIdentity(data) {
  const name = data.namaLengkap;
  document.getElementById('candidateAvatar').textContent = getInitials(name);
  document.getElementById('candidateName').textContent   = name;

  const contacts = document.getElementById('candidateContacts');
  contacts.innerHTML = '';

  const contactItems = [
    { icon: '✉', value: data.email,    label: 'Email'   },
    { icon: '📞', value: data.telepon,  label: 'Telepon' },
    { icon: '📍', value: data.lokasi,   label: 'Lokasi'  },
    { icon: '🔗', value: data.linkedin ? `linkedin.com/in/${data.linkedin}` : null, label: 'LinkedIn' },
  ];

  contactItems.forEach(item => {
    if (!item.value || item.value === 'Tidak tercantum') return;
    const span = document.createElement('span');
    span.className = 'contact-item';
    span.innerHTML = `<span aria-hidden="true">${item.icon}</span>${escapeHtml(item.value)}`;
    contacts.appendChild(span);
  });

  if (!contacts.children.length) {
    contacts.innerHTML = '<span class="contact-item" style="color:var(--muted-light)">Kontak tidak tercantum</span>';
  }
}

/**
 * Renders the Skill Match Score card with animated progress bar.
 */
function renderScoreCard(matchResult, cvSkills) {
  const scoreValueEl = document.getElementById('scoreValue');
  const progressFill = document.getElementById('progressFill');
  const progressBar  = document.getElementById('progressBar');
  const scoreDescEl  = document.getElementById('scoreDesc');

  if (matchResult.score === null) {
    scoreValueEl.textContent = '—';
    scoreDescEl.textContent  = 'Masukkan Target Posisi / Job Keywords untuk menghitung skor kecocokan.';
    progressFill.style.width      = '0%';
    progressFill.style.background = 'var(--border)';
    progressBar.setAttribute('aria-valuenow', 0);
    return;
  }

  const { score, label, color } = { ...matchResult, ...scoreCategory(matchResult.score) };
  scoreValueEl.textContent = `${score}%`;
  scoreValueEl.style.color = color;
  scoreDescEl.textContent  = label;

  progressBar.setAttribute('aria-valuenow', score);

  // Animate the progress fill on next frame
  requestAnimationFrame(() => {
    setTimeout(() => {
      progressFill.style.width      = `${score}%`;
      progressFill.style.background = color;
    }, 60);
  });
}

/**
 * Renders the profile summary text.
 */
function renderSummary(summary) {
  const el = document.getElementById('summaryText');
  if (summary === 'Tidak tercantum') {
    el.textContent  = summary;
    el.className    = 'section-body muted-text';
  } else {
    el.textContent = summary;
    el.className   = 'section-body';
  }
}

/**
 * Renders the education field.
 */
function renderEducation(education) {
  const el = document.getElementById('educationText');
  if (education === 'Tidak tercantum') {
    el.textContent = education;
    el.className   = 'section-body muted-text';
  } else {
    el.textContent = education;
    el.className   = 'section-body';
  }
}

/**
 * Renders skill badges, highlighting matched ones in green.
 * @param {string[]} skills  - All extracted skills
 * @param {string[]} matched - Keywords that matched
 */
function renderSkillBadges(skills, matched) {
  const container = document.getElementById('skillBadges');
  container.innerHTML = '';

  if (!skills.length) {
    container.innerHTML = '<span class="badge badge-na">Tidak tercantum</span>';
    return;
  }

  const matchedLower = matched.map(m => m.toLowerCase());

  skills.forEach(skill => {
    const isMatched = matchedLower.some(m =>
      skill.toLowerCase().includes(m) || m.includes(skill.toLowerCase())
    );
    const badge = document.createElement('span');
    badge.className = `badge ${isMatched ? 'badge-skill matched' : 'badge-skill'}`;
    badge.title     = isMatched ? 'Skill ini cocok dengan target posisi' : '';
    badge.textContent = skill;
    if (isMatched) {
      badge.innerHTML = `✓ ${escapeHtml(skill)}`;
    }
    container.appendChild(badge);
  });
}

/**
 * Renders certification badges.
 */
function renderCertifications(certs) {
  const container = document.getElementById('certBadges');
  container.innerHTML = '';

  if (!certs.length) {
    container.innerHTML = '<span class="badge badge-na">Tidak tercantum</span>';
    return;
  }

  certs.forEach(cert => {
    const badge = document.createElement('span');
    badge.className   = 'badge badge-cert';
    badge.textContent = cert;
    container.appendChild(badge);
  });
}

/**
 * Renders the work experience timeline.
 * @param {Array<{jabatan, perusahaan, periode, deskripsi}>} experiences
 */
function renderExperienceTimeline(experiences) {
  const timeline = document.getElementById('experienceTimeline');
  timeline.innerHTML = '';

  if (!experiences.length) {
    timeline.innerHTML = '<li style="color:var(--muted-light);font-style:italic;font-size:13px">Tidak tercantum</li>';
    return;
  }

  experiences.forEach(exp => {
    const li = document.createElement('li');
    li.className = 'timeline-item';

    li.innerHTML = `
      <span class="timeline-dot" aria-hidden="true"></span>
      <p class="timeline-role">${escapeHtml(exp.jabatan)}</p>
      <p class="timeline-company">${escapeHtml(exp.perusahaan)}</p>
      ${exp.periode ? `<p class="timeline-period">🗓 ${escapeHtml(exp.periode)}</p>` : ''}
      ${exp.deskripsi ? `<p class="timeline-desc">${escapeHtml(exp.deskripsi)}</p>` : ''}
    `;

    timeline.appendChild(li);
  });
}

/* ============================================================
   6. JSON OUTPUT HANDLER
   Builds and renders the structured JSON view, plus copy/download.
   ============================================================ */

/** Global ref to the latest extracted JSON for copy/download operations */
let _lastJsonData = null;

/**
 * Builds the final JSON object (candidate data + match metadata),
 * renders it into the <code> block with simple syntax highlighting.
 *
 * @param {Object} data        - Parsed candidate data
 * @param {Object} matchResult - Skill match result
 */
function renderJsonOutput(data, matchResult) {
  const output = {
    candidateProfile: {
      namaLengkap:        data.namaLengkap,
      email:              data.email,
      telepon:            data.telepon,
      lokasi:             data.lokasi,
      linkedin:           data.linkedin || 'Tidak tercantum',
    },
    ringkasanProfil:      data.ringkasanProfil,
    pendidikanTerakhir:   data.pendidikanTerakhir,
    pengalamanKerja:      data.pengalamanKerja,
    hardSkills:           data.hardSkills.length ? data.hardSkills : ['Tidak tercantum'],
    sertifikasi:          data.sertifikasi.length ? data.sertifikasi : ['Tidak tercantum'],
    skillMatchAnalysis: {
      score:          matchResult.score !== null ? `${matchResult.score}%` : 'N/A (keyword tidak diisi)',
      matchedSkills:  matchResult.matched,
      unmatchedSkills: matchResult.unmatched,
    },
    metadata: {
      extractedAt: new Date().toISOString(),
      parser:      'CV Information Extractor v1.0',
    }
  };

  _lastJsonData = output;
  document.getElementById('jsonCode').innerHTML = syntaxHighlightJson(JSON.stringify(output, null, 2));
}

/**
 * Applies simple syntax highlighting to a JSON string using
 * span tags with inline color styles (safe inside <pre><code>).
 * @param {string} jsonStr
 * @returns {string} - HTML string with colored spans
 */
function syntaxHighlightJson(jsonStr) {
  // Escape HTML first, then colorize token types
  return escapeHtml(jsonStr).replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    match => {
      let style = 'color:#89dceb'; // string default
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          style = 'color:#89b4fa'; // key
        } else {
          style = 'color:#a6e3a1'; // string value
        }
      } else if (/true|false/.test(match)) {
        style = 'color:#f38ba8';   // boolean
      } else if (/null/.test(match)) {
        style = 'color:#f38ba8';   // null
      } else {
        style = 'color:#fab387';   // number
      }
      return `<span style="${style}">${match}</span>`;
    }
  );
}

/**
 * Copies the JSON string to the clipboard and shows a toast.
 */
function copyJsonToClipboard() {
  if (!_lastJsonData) return;
  const jsonStr = JSON.stringify(_lastJsonData, null, 2);
  navigator.clipboard.writeText(jsonStr)
    .then(() => showToast('JSON berhasil disalin ke clipboard!', 'success'))
    .catch(() => {
      // Fallback for browsers without clipboard API
      const ta = document.createElement('textarea');
      ta.value = jsonStr;
      ta.style.position = 'fixed';
      ta.style.opacity  = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('JSON berhasil disalin!', 'success');
    });
}

/**
 * Triggers a browser download of the JSON file.
 * Filename uses the candidate name (slugified).
 */
function downloadJson() {
  if (!_lastJsonData) return;
  const jsonStr  = JSON.stringify(_lastJsonData, null, 2);
  const blob     = new Blob([jsonStr], { type: 'application/json' });
  const url      = URL.createObjectURL(blob);
  const a        = document.createElement('a');
  const rawName  = _lastJsonData.candidateProfile?.namaLengkap || 'kandidat';
  const fileName = `cv_${rawName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}.json`;

  a.href     = url;
  a.download = fileName;
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Mengunduh ${fileName}`, 'success');
}

/* ============================================================
   7. EVENT LISTENERS & BOOTSTRAP
   Wires up all UI interactions.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ---- Element References ---- */
  const cvTextEl      = document.getElementById('cvText');
  const jobKwEl       = document.getElementById('jobKeywords');
  const btnExtract    = document.getElementById('btnExtract');
  const btnSample1    = document.getElementById('btnSample1');
  const btnSample2    = document.getElementById('btnSample2');
  const emptyState    = document.getElementById('emptyState');
  const resultContent = document.getElementById('resultContent');
  const tabBtnCard    = document.getElementById('tabBtnCard');
  const tabBtnJson    = document.getElementById('tabBtnJson');
  const tabCard       = document.getElementById('tabCard');
  const tabJson       = document.getElementById('tabJson');
  const btnCopyJson   = document.getElementById('btnCopyJson');
  const btnDownloadJson = document.getElementById('btnDownloadJson');

  /* ---- Load Sample CV 1 ---- */
  btnSample1.addEventListener('click', () => {
    cvTextEl.value = SAMPLE_CVS.cv1;
    jobKwEl.value  = 'Python, SQL, Apache Spark, BigQuery, dbt, ETL, Data Engineering';
    cvTextEl.focus();
    showToast('Contoh CV 1 (Data Engineer) dimuat.');
  });

  /* ---- Load Sample CV 2 ---- */
  btnSample2.addEventListener('click', () => {
    cvTextEl.value = SAMPLE_CVS.cv2;
    jobKwEl.value  = 'React.js, Node.js, TypeScript, PostgreSQL, REST API, Docker';
    cvTextEl.focus();
    showToast('Contoh CV 2 (Full Stack Developer) dimuat.');
  });

  /* ---- Tab Switching ---- */
  function switchTab(activeBtn, activePane, inactiveBtn, inactivePane) {
    activeBtn.classList.add('active');
    activeBtn.setAttribute('aria-selected', 'true');
    activePane.classList.remove('hidden');
    activePane.classList.add('active');

    inactiveBtn.classList.remove('active');
    inactiveBtn.setAttribute('aria-selected', 'false');
    inactivePane.classList.add('hidden');
    inactivePane.classList.remove('active');
  }

  tabBtnCard.addEventListener('click', () => switchTab(tabBtnCard, tabCard, tabBtnJson, tabJson));
  tabBtnJson.addEventListener('click', () => switchTab(tabBtnJson, tabJson, tabBtnCard, tabCard));

  /* ---- Main Extraction Handler ---- */
  btnExtract.addEventListener('click', () => {
    const rawText    = cvTextEl.value.trim();
    const keywordsRaw = jobKwEl.value.trim();

    // Validate that there is text to parse
    if (!rawText) {
      showToast('Silakan tempelkan teks CV terlebih dahulu.', 'error');
      cvTextEl.focus();
      return;
    }

    // Visual feedback on button
    btnExtract.disabled    = true;
    btnExtract.textContent = 'Mengekstrak…';

    // Use setTimeout to allow UI to repaint before heavy parsing
    setTimeout(() => {
      try {
        const parsedData   = parseCV(rawText);
        const jobKeywords  = tokenizeKeywords(keywordsRaw);
        const matchResult  = computeSkillMatch(parsedData.hardSkills, jobKeywords);

        // Show result panel
        emptyState.classList.add('hidden');
        resultContent.classList.remove('hidden');

        // Render all components
        renderResults(parsedData, matchResult);

        // Switch to card tab by default on each extraction
        switchTab(tabBtnCard, tabCard, tabBtnJson, tabJson);

        // Scroll result panel into view on mobile
        if (window.innerWidth <= 900) {
          document.getElementById('resultPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        showToast('Ekstraksi berhasil!', 'success');
      } catch (err) {
        console.error('[CV Extractor] Parse error:', err);
        showToast('Terjadi kesalahan saat parsing. Periksa format CV.', 'error');
      } finally {
        btnExtract.disabled     = false;
        btnExtract.innerHTML    = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2"/><path d="M21 21l-4.35-4.35" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> Ekstrak Informasi CV`;
      }
    }, 50);
  });

  /* ---- JSON Action Buttons ---- */
  btnCopyJson.addEventListener('click', copyJsonToClipboard);
  btnDownloadJson.addEventListener('click', downloadJson);

  /* ---- Keyboard shortcut: Ctrl+Enter to extract ---- */
  cvTextEl.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      btnExtract.click();
    }
  });

}); // end DOMContentLoaded
