import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { html, branded, filename } = req.body;

  try {
    const browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });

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

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: branded ? '28mm' : '12mm',
        right: '12mm',
        bottom: branded ? '18mm' : '12mm',
        left: '12mm'
      },
      displayHeaderFooter: branded,
      headerTemplate,
      footerTemplate
    });

    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename || 'CV.pdf'}"`);
    res.send(pdf);

  } catch (err) {
    console.error('PDF error:', err);
    res.status(500).json({ error: err.message });
  }
}