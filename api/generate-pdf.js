import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb'
    }
  }
};

function buildHTML(cvData, branded) {
  const { firstName, lastName, jobTitle, consultant, language, email, phone, location, linkedin,
          profile, photoUrl, experience, skills, education, certifications, languages, yearFilter } = cvData;

  const name = [firstName, lastName].filter(Boolean).join(' ');
  const contact = [email, phone, location, linkedin].filter(Boolean).join('  ·  ');
  const cutoffYear = new Date().getFullYear() - (yearFilter || 50);

  function parseEndYear(period) {
    if (!period) return 9999;
    const lower = period.toLowerCase();
    if (lower.includes('present') || lower.includes('nu') || lower.includes('current')) return 9999;
    const years = period.match(/\d{4}/g);
    return years ? parseInt(years[years.length - 1]) : 9999;
  }

  const da = language === 'da';
  const t = {
    profile:          da ? 'PROFIL'          : 'PROFILE',
    experience:       da ? 'ERFARING'        : 'EXPERIENCE',
    skills:           da ? 'KOMPETENCER'     : 'SKILLS',
    education:        da ? 'UDDANNELSE'      : 'EDUCATION',
    certifications:   da ? 'CERTIFICERINGER' : 'CERTIFICATIONS',
    languages:        da ? 'SPROG'           : 'LANGUAGES',
    tech:             da ? 'Teknologi'       : 'Tech',
  };

  const visibleExp = (experience || []).filter(e => e.forceInclude || parseEndYear(e.period) >= cutoffYear);
  const topSkills = (skills || []).filter(s => typeof s === 'object' && s.top);
  const allSkills = (skills || []).map(s => typeof s === 'string' ? s : s.name);

  const expHTML = visibleExp.map(e => `
    <div class="exp-item">
      <div class="exp-header">
        <span class="exp-role">${e.role || ''}</span>
        <span class="exp-period">${e.period || ''}</span>
      </div>
      <div class="exp-company">${e.company || ''}</div>
      <div class="exp-desc">${(e.description || '').replace(/\n/g, '<br>').replace(/^- /gm, '• ')}</div>
      ${e.techStack ? `<div class="exp-tech"><span class="exp-tech-label">${t.tech}:</span> ${e.techStack}</div>` : ''}
    </div>`).join('');

  const topSkillsHTML = topSkills.length ? `
    <div class="top-skills">
      <div class="top-skills-label">TOP SKILLS</div>
      <div class="top-skills-chips">
        ${topSkills.map(s => `<span class="top-chip${branded?' branded':''}">${s.name}</span>`).join('')}
      </div>
    </div>` : '';

  const skillsHTML = allSkills.map(s => `<span class="skill-chip">${s}</span>`).join('');
  const eduHTML = (education || []).map(e => `
    <div class="edu-item">
      <div class="edu-degree">${e.degree || ''}</div>
      <div class="edu-school">${e.school || ''}</div>
      <div class="edu-period">${e.period || ''}</div>
      ${e.description ? `<div class="edu-desc">${e.description}</div>` : ''}
    </div>`).join('');

  const certHTML = (certifications || []).map(c => `
    <div class="cert-item">
      <div class="cert-name">${c.name || ''}</div>
      <div class="cert-meta">${[c.issuer, c.year].filter(Boolean).join(' · ')}</div>
    </div>`).join('');

  const langHTML = (languages || []).map(l => `
    <div class="lang-item">
      <span>${l.language || ''}</span>
      <span class="lang-level">${l.level || ''}</span>
    </div>`).join('');

  const logoHTML = '';

  const photoHTML = photoUrl
    ? `<img src="${photoUrl}" class="photo" alt="">`
    : `<div class="photo-placeholder"></div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'DM Sans', sans-serif; background: white; color: #1e1e1e; }

.cv-header { padding: 20px 32px 20px; display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: start; border-bottom: 1px solid #e2ddd7; }
.cv-name { font-family: 'DM Serif Display', serif; font-size: 2rem; color: #1a2e4a; line-height: 1.1; margin-bottom: 4px; }
.cv-title { font-size: 0.9rem; color: #2d5a8a; font-weight: 500; margin-bottom: 6px; }
.cv-consultant { font-size: 0.78rem; color: #6e6e6e; margin-top: 16px; margin-bottom: 4px; line-height: 1.6; }
.cv-consultant strong { color: #1e1e1e; font-weight: 600; }
.cv-contact { font-size: 0.78rem; color: #6e6e6e; }
.photo { width: 100px; height: 120px; object-fit: cover; border-radius: 4px; }
.photo-placeholder { width: 100px; height: 120px; background: #e2ddd7; border-radius: 4px; }
.cv-body { padding: 14px 32px; }
.cv-section { margin-bottom: 14px; }
.section-title { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #2d5a8a; margin-bottom: 12px; padding-bottom: 5px; border-bottom: 1.5px solid ${branded ? '#c8a96e' : '#e2ddd7'}; page-break-after: avoid; break-after: avoid; }
.profile-text { font-size: 0.88rem; line-height: 1.7; color: #333; }
.top-skills { margin-top: 14px; }
.top-skills-label { font-size: 0.65rem; font-weight: 700; letter-spacing: 1.5px; color: #6e6e6e; margin-bottom: 7px; }
.top-skills-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.top-chip { background: #1a2e4a; color: white; padding: 4px 12px; border-radius: 5px; font-size: 0.78rem; font-weight: 600; }
.top-chip.branded { background: #c8a96e; color: #1a2e4a; }
.exp-item { margin-bottom: 18px; page-break-inside: avoid; break-inside: avoid; }
.exp-header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 4px; margin-bottom: 2px; }
.exp-role { font-weight: 600; font-size: 0.9rem; }
.exp-period { font-size: 0.78rem; color: #6e6e6e; }
.exp-company { font-size: 0.82rem; color: #2d5a8a; margin-bottom: 6px; }
.exp-desc { font-size: 0.82rem; line-height: 1.65; color: #444; }
.exp-tech { font-size: 0.75rem; color: #6e6e6e; margin-top: 12px; }
.exp-tech-label { font-weight: 600; color: #2d5a8a; }
.skills-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.skill-chip { background: #f4f2ee; border: 1px solid #e2ddd7; color: #1e1e1e; font-size: 0.76rem; padding: 3px 10px; border-radius: 4px; }
.edu-item { margin-bottom: 14px; page-break-inside: avoid; break-inside: avoid; }
.edu-degree { font-weight: 600; font-size: 0.88rem; }
.edu-school { font-size: 0.82rem; color: #2d5a8a; }
.edu-period { font-size: 0.78rem; color: #6e6e6e; }
.edu-desc { font-size: 0.8rem; color: #555; margin-top: 3px; line-height: 1.5; }
.lang-item { display: flex; justify-content: space-between; font-size: 0.85rem; padding: 3px 0; border-bottom: 1px solid #f0f0f0; }
.lang-level { color: #6e6e6e; font-size: 0.8rem; }
.cert-item { margin-bottom: 10px; page-break-inside: avoid; break-inside: avoid; }
.cert-name { font-weight: 600; font-size: 0.88rem; }
.cert-meta { font-size: 0.78rem; color: #6e6e6e; margin-top: 1px; }
</style>
</head>
<body>
${logoHTML}
<div class="cv-header">
  <div>
    <div class="cv-name">${name}</div>
    <div class="cv-title">${jobTitle || ''}</div>
    ${consultant ? `<div class="cv-consultant"><strong>${language === 'da' ? 'Konsulentansvarlig hos One B Group' : 'Contact at One B Group'}:</strong> ${consultant}</div>` : ''}
    <div class="cv-contact">${contact}</div>
  </div>
  ${photoHTML}
</div>
<div class="cv-body">
  <div class="cv-section">
    <div class="section-title">${t.profile}</div>
    <div class="profile-text">${(profile || '').replace(/\n/g, '<br>')}</div>
    ${topSkillsHTML}
  </div>
  ${visibleExp.length ? `<div class="cv-section"><div class="section-title">${t.experience}</div>${expHTML}</div>` : ''}
  ${allSkills.length ? `<div class="cv-section"><div class="section-title">${t.skills}</div><div class="skills-grid">${skillsHTML}</div></div>` : ''}
  ${education && education.length ? `<div class="cv-section"><div class="section-title">${t.education}</div>${eduHTML}</div>` : ''}
  ${certifications && certifications.length ? `<div class="cv-section"><div class="section-title">${t.certifications}</div>${certHTML}</div>` : ''}
  ${languages && languages.length ? `<div class="cv-section"><div class="section-title">${t.languages}</div>${langHTML}</div>` : ''}
</div>
</body>
</html>`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { cvData, branded, filename } = req.body;

  try {
    const html = buildHTML(cvData, branded);

    const browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });

    // Header shows from page 2 onwards - @page :first removes top margin on page 1
    const headerTemplate = branded ? `
      <div style="width:100%; text-align:center; padding: 8px 0; font-size:9px; font-family: sans-serif; color: #333;">
        <div style="font-weight:700; letter-spacing:4px; margin-bottom:3px;">ONE B GROUP</div>
        <div style="display:flex; align-items:center; justify-content:center; gap:8px;">
          <div style="width:35px; height:0.5px; background:#aaa;"></div>
          <div style="font-size:6px; letter-spacing:2px; color:#888;">PEOPLE, CULTURE, TECH</div>
          <div style="width:35px; height:0.5px; background:#aaa;"></div>
        </div>
      </div>` : '<span></span>';

    const footerTemplate = branded ? `
      <div style="width:100%; display:flex; justify-content:space-between; padding: 0 20mm; font-size:7px; font-family:sans-serif; color:#aaa;">
        <span>onebgroup.dk</span>
        <span><span class="pageNumber"></span>/<span class="totalPages"></span></span>
      </div>` : '<span></span>';

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: branded ? '18mm' : '10mm',
        right: '10mm',
        bottom: branded ? '14mm' : '10mm',
        left: '10mm'
      },
      displayHeaderFooter: branded,
      headerTemplate,
      footerTemplate
    });

    await browser.close();

    const buffer = Buffer.from(pdfBuffer);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename || 'CV.pdf'}"`);
    res.setHeader('Content-Length', buffer.length);
    res.end(buffer);

  } catch (err) {
    console.error('PDF error:', err);
    res.status(500).json({ error: err.message });
  }
}