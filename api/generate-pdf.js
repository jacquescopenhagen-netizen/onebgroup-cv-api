import puppeteer from 'puppeteer';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { html, branded, filename } = req.body;

  const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });

  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: branded ? '30mm' : '10mm', right: '10mm', bottom: '10mm', left: '10mm' },
    displayHeaderFooter: branded,
    headerTemplate: branded ? `
      <div style="width:100%; text-align:center; padding:6px 0; font-size:10px; -webkit-print-color-adjust:exact;">
        <div style="font-family:sans-serif; font-weight:700; letter-spacing:4px; color:#333; margin-bottom:4px;">ONE B GROUP</div>
        <div style="display:flex; align-items:center; justify-content:center; gap:8px;">
          <div style="width:40px; height:0.5px; background:#aaa;"></div>
          <div style="font-family:sans-serif; font-size:7px; letter-spacing:2px; color:#888;">PEOPLE, CULTURE, TECH</div>
          <div style="width:40px; height:0.5px; background:#aaa;"></div>
        </div>
      </div>` : '<span></span>',
    footerTemplate: '<span></span>'
  });

  await browser.close();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename || 'CV.pdf'}"`);
  res.send(pdf);
}