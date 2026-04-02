const puppeteer = require('puppeteer');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { html, branded } = req.body;

  const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });

  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '25mm', right: '10mm', bottom: '10mm', left: '10mm' },
    displayHeaderFooter: branded,
    headerTemplate: branded ? `
      <div style="width:100%; text-align:center; padding: 8px 0; font-size:10px;">
        <div style="font-family:sans-serif; font-weight:700; letter-spacing:4px; color:#333;">ONE B GROUP</div>
        <div style="font-family:sans-serif; font-size:7px; letter-spacing:2px; color:#888;">PEOPLE, CULTURE, TECH</div>
      </div>` : '<span></span>',
    footerTemplate: '<span></span>'
  });

  await browser.close();

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=CV.pdf');
  res.send(pdf);
}