// const fs = require('fs');
// const path = require('path');
// const crypto = require('crypto');
// const { v2: cloudinary } = require('cloudinary');
// const config = require('./env');

// const { cloudName, apiKey, apiSecret } = config.cloudinary;
// const configured = Boolean(cloudName && apiKey && apiSecret);

// if (configured) {
//   cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
// }

// const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// /**
//  * Upload one multer memory file. Uses Cloudinary when configured, otherwise
//  * stores it in server/uploads (served from /uploads).
//  */
// async function uploadImage(file, folder = 'retail-erp') {
//   if (configured) {
//     return new Promise((resolve, reject) => {
//       const stream = cloudinary.uploader.upload_stream(
//         { folder: `retail-erp/${folder}`, resource_type: 'image' },
//         (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }))
//       );
//       stream.end(file.buffer);
//     });
//   }
//   const dir = path.join(__dirname, '..', 'uploads');
//   await fs.promises.mkdir(dir, { recursive: true });
//   const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] || '.img'}`;
//   await fs.promises.writeFile(path.join(dir, name), file.buffer);
//   return { url: `/uploads/${name}`, publicId: null };
// }

// async function uploadImages(files = [], folder) {
//   const out = [];
//   for (const f of files) out.push(await uploadImage(f, folder));
//   return out;
// }

// module.exports = { uploadImage, uploadImages, cloudinaryConfigured: configured };





//------------------------------------------

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const config = require('./env');

const { cloudName, apiKey, apiSecret } = config.cloudinary;
const configured = Boolean(cloudName && apiKey && apiSecret);

if (configured) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

/**
 * Upload one multer memory file. Uses Cloudinary when configured, otherwise
 * stores it in server/uploads (served from /uploads).
 */
async function uploadImage(file, folder = 'retail-erp') {
  if (configured) {
    try {
      return await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `retail-erp/${folder}`, resource_type: 'image', timeout: 20000 },
          (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }))
        );
        stream.end(file.buffer);
      });
    } catch (err) {
      // Cloudinary unreachable or rejected the upload: keep the app working by saving locally.
      console.warn(`[upload] Cloudinary failed (${(err && err.message) || err}). Saved locally instead.`);
    }
  }
  const dir = path.join(__dirname, '..', 'uploads');
  await fs.promises.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] || '.img'}`;
  await fs.promises.writeFile(path.join(dir, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: null };
}

async function uploadImages(files = [], folder) {
  const out = [];
  for (const f of files) out.push(await uploadImage(f, folder));
  return out;
}

module.exports = { uploadImage, uploadImages, cloudinaryConfigured: configured };
