/* eslint-disable no-console */
// Usage: npm run seed:images
// Creates a local placeholder picture (SVG, no internet needed) for every product that has no
// photo or still points to the old picsum.photos link. Photos you uploaded yourself are kept.
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { Item } = require('./models');

const COLORS = ['#0f766e', '#1d4ed8', '#9333ea', '#be123c', '#b45309', '#475569', '#15803d', '#c2410c'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

function svgFor(name, color) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<rect width="600" height="600" fill="${color}"/>
<circle cx="300" cy="250" r="110" fill="rgba(255,255,255,0.18)"/>
<text x="300" y="285" font-family="Arial, sans-serif" font-size="96" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(initials)}</text>
<text x="300" y="450" font-family="Arial, sans-serif" font-size="34" fill="#ffffff" text-anchor="middle">${esc(name)}</text>
</svg>`;
}

(async () => {
  try {
    await connectDB();
    const dir = path.join(__dirname, 'uploads', 'samples');
    fs.mkdirSync(dir, { recursive: true });

    const items = await Item.find({
      $or: [
        { images: { $exists: false } },
        { images: { $size: 0 } },
        { images: { $elemMatch: { $regex: 'picsum\\.photos' } } },
      ],
    });

    let n = 0;
    for (const item of items) {
      const code = String(item.itemId || item.sku || item._id).replace(/[^a-zA-Z0-9_-]/g, '_');
      fs.writeFileSync(path.join(dir, `${code}.svg`), svgFor(item.productName, COLORS[n % COLORS.length]));
      await Item.updateOne({ _id: item._id }, { $set: { images: [`/uploads/samples/${code}.svg`] } });
      n += 1;
    }
    console.log(`[images] Updated ${n} product(s).`);
  } catch (err) {
    console.error('[images] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
