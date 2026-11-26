// /* eslint-disable no-console */
// // Usage:
// //   npm run seed              -> creates the admin + settings (+ sample master data if the DB is empty)
// //   npm run seed:reset        -> WIPES the database first, then seeds
// //   node seed.js --minimal    -> only admin + settings (no sample products/sellers/offers)
// const mongoose = require("mongoose");
// const config = require("./config/env");
// const connectDB = require("./config/db");
// const { User, Category, Item, Counter, Offer, BusinessSetting, StockHistory } = require("./models");
// const { assignSeller } = require("./services/counterService");

// const args = process.argv.slice(2);
// const RESET = args.includes("--reset");
// const MINIMAL = args.includes("--minimal");

// const rupees = (n) => Math.round(n * 100);

// async function seed() {
//   await connectDB();

//   if (RESET) {
//     console.log("[seed] Dropping all collections...");
//     await mongoose.connection.dropDatabase();
//     await connectDB();
//   }

//   // ---- settings ----
//   const settings = await BusinessSetting.getSettings();
//   if (!settings.address) {
//     settings.storeName = "Retail Store";
//     settings.address = "12 Market Road, Kanpur, Uttar Pradesh 208001";
//     settings.phone = "9876500000";
//     settings.email = "store@retail.local";
//     await settings.save();
//   }

//   // ---- admin ----
//   const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@retail.local").toLowerCase();
//   const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
//   let admin = await User.findOne({ email: adminEmail });
//   if (!admin) {
//     admin = await User.create({
//       name: "Store Admin",
//       username: "admin",
//       email: adminEmail,
//       mobile: "9000000001",
//       password: adminPassword,
//       role: "ADMIN",
//     });
//     console.log(`[seed] Admin created: ${adminEmail} / ${adminPassword}`);
//   } else console.log("[seed] Admin already exists");

//   if (MINIMAL || (await Item.countDocuments()) > 0) {
//     console.log(
//       MINIMAL
//         ? "[seed] Minimal seed done."
//         : "[seed] Sample data skipped (products already exist).",
//     );
//     return;
//   }

//   // ---- categories ----
//   const cats = await Category.insertMany([
//     { categoryName: "Jacket", categoryCode: "CAT01", description: "Jackets and outerwear" },
//     {
//       categoryName: "Saree",
//       categoryCode: "CAT02",
//       description: "Traditional and designer sarees",
//     },
//     { categoryName: "Shirt", categoryCode: "CAT03", description: "Casual and formal shirts" },
//     { categoryName: "Jeans", categoryCode: "CAT04", description: "Denim jeans" },
//     { categoryName: "Shoes", categoryCode: "CAT05", description: "Footwear" },
//   ]);
//   const cat = Object.fromEntries(cats.map((c) => [c.categoryCode, c._id]));

//   // ---- products (prices in paise) ----
//   const products = [
//     [
//       "Daniel Jacket",
//       "D01",
//       "DAN-JKT-01",
//       "CAT01",
//       "Daniel",
//       1500,
//       900,
//       12,
//       25,
//       ["M", "L", "XL"],
//       ["Black", "Navy"],
//     ],
//     [
//       "Denim Jacket",
//       "D02",
//       "DEN-JKT-02",
//       "CAT01",
//       "Levi Style",
//       2200,
//       1400,
//       12,
//       18,
//       ["M", "L", "XL"],
//       ["Blue"],
//     ],
//     [
//       "Banarasi Saree",
//       "S01",
//       "BAN-SAR-01",
//       "CAT02",
//       "Kashi Weaves",
//       2000,
//       1200,
//       5,
//       30,
//       [],
//       ["Red", "Maroon", "Gold"],
//     ],
//     [
//       "Silk Saree",
//       "S02",
//       "SLK-SAR-02",
//       "CAT02",
//       "Kashi Weaves",
//       3500,
//       2200,
//       5,
//       15,
//       [],
//       ["Green", "Pink"],
//     ],
//     [
//       "Formal Shirt",
//       "SH01",
//       "FRM-SHT-01",
//       "CAT03",
//       "Arrow Line",
//       900,
//       500,
//       12,
//       40,
//       ["S", "M", "L", "XL"],
//       ["White", "Light Blue"],
//     ],
//     [
//       "Casual Shirt",
//       "SH02",
//       "CAS-SHT-02",
//       "CAT03",
//       "Arrow Line",
//       750,
//       420,
//       12,
//       35,
//       ["S", "M", "L", "XL"],
//       ["Checked", "Grey"],
//     ],
//     [
//       "Blue Jeans",
//       "J01",
//       "BLU-JNS-01",
//       "CAT04",
//       "Denim Co",
//       1400,
//       800,
//       12,
//       3,
//       ["30", "32", "34", "36"],
//       ["Blue"],
//     ],
//     [
//       "Black Jeans",
//       "J02",
//       "BLK-JNS-02",
//       "CAT04",
//       "Denim Co",
//       1500,
//       850,
//       12,
//       22,
//       ["30", "32", "34", "36"],
//       ["Black"],
//     ],
//     [
//       "Running Shoes",
//       "SHO1",
//       "RUN-SHO-01",
//       "CAT05",
//       "Stride",
//       2800,
//       1700,
//       18,
//       14,
//       ["7", "8", "9", "10"],
//       ["Grey", "Black"],
//     ],
//     [
//       "Leather Loafers",
//       "SHO2",
//       "LTH-SHO-02",
//       "CAT05",
//       "Stride",
//       3200,
//       2000,
//       18,
//       10,
//       ["7", "8", "9", "10"],
//       ["Brown"],
//     ],
//   ];
//   const items = [];
//   for (const [
//     productName,
//     itemId,
//     sku,
//     code,
//     brand,
//     sell,
//     buy,
//     tax,
//     stock,
//     sizes,
//     colors,
//   ] of products) {
//     items.push(
//       await Item.create({
//         productName,
//         itemId,
//         sku,
//         category: cat[code],
//         brand,
//         description: `${productName} by ${brand}. Quality assured.`,
//         sellingPrice: rupees(sell),
//         purchasePrice: rupees(buy),
//         taxRate: tax,
//         stock,
//         minimumStock: 5,
//         sizes,
//         colors,
//         images: [],
//       }),
//     );
//   }
//   await StockHistory.insertMany(
//     items.map((i) => ({
//       item: i._id,
//       movementType: "PURCHASE_IN",
//       quantity: i.stock,
//       previousStock: 0,
//       newStock: i.stock,
//       referenceType: "MANUAL",
//       reason: "Opening stock",
//       createdBy: admin._id,
//     })),
//   );

//   // ---- sellers + counters ----
//   const sellerPassword = process.env.SEED_SELLER_PASSWORD || "Seller@12345";
//   const s1 = await User.create({
//     name: "Rahul Seller",
//     username: "seller1",
//     email: "seller1@retail.local",
//     mobile: "9000000002",
//     password: sellerPassword,
//     role: "SELLER",
//   });
//   const s2 = await User.create({
//     name: "Priya Seller",
//     username: "seller2",
//     email: "seller2@retail.local",
//     mobile: "9000000003",
//     password: sellerPassword,
//     role: "SELLER",
//   });
//   const c1 = new Counter({
//     counterName: "Main Counter",
//     counterCode: "C01",
//     location: "Ground floor, entrance",
//   });
//   await assignSeller(c1, s1._id);
//   await c1.save();
//   const c2 = new Counter({
//     counterName: "Counter 2",
//     counterCode: "C02",
//     location: "Ground floor, ethnic wear",
//   });
//   await assignSeller(c2, s2._id);
//   await c2.save();
//   await Counter.create({ counterName: "Counter 3", counterCode: "C03", location: "First floor" });

//   // ---- offers ----
//   const now = new Date();
//   const nextYear = new Date(now.getTime() + 365 * 86400000);
//   await Offer.create([
//     {
//       name: "10% off",
//       couponCode: "SAVE10",
//       description: "10% off on any order above Rs. 1,000",
//       discountType: "PERCENTAGE",
//       discountValue: 10,
//       minimumOrderAmount: rupees(1000),
//       maximumDiscount: rupees(1000),
//       startDate: now,
//       endDate: nextYear,
//     },
//     {
//       name: "Flat Rs. 200 off",
//       couponCode: "SAVE200",
//       description: "Flat Rs. 200 off on orders above Rs. 2,000",
//       discountType: "FIXED",
//       discountValue: rupees(200),
//       minimumOrderAmount: rupees(2000),
//       startDate: now,
//       endDate: nextYear,
//     },
//   ]);

//   console.log(
//     "[seed] Sample data created: 5 categories, 10 products, 2 sellers, 3 counters, 2 coupons.",
//   );
//   console.log(
//     `[seed] Sellers: seller1@retail.local / seller2@retail.local  password: ${sellerPassword}`,
//   );
// }

// seed()
//   .then(() => mongoose.disconnect())
//   .then(() => {
//     console.log("[seed] Done.");
//     process.exit(0);
//   })
//   .catch((err) => {
//     console.error("[seed] Failed:", err);
//     process.exit(1);
//   });

// module.exports = { config };















//------------------------------------------------------


/* eslint-disable no-console */
// Usage:
//   npm run seed              -> creates the admin + settings (+ sample master data if the DB is empty)
//   npm run seed:reset        -> WIPES the database first, then seeds
//   node seed.js --minimal    -> only admin + settings (no sample products/sellers/offers)
const mongoose = require('mongoose');
const config = require('./config/env');
const connectDB = require('./config/db');
const {
  User, Category, Item, Counter, Offer, BusinessSetting, StockHistory,
} = require('./models');
const { assignSeller } = require('./services/counterService');

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const MINIMAL = args.includes('--minimal');

const rupees = (n) => Math.round(n * 100);

async function seed() {
  await connectDB();

  if (RESET) {
    console.log('[seed] Dropping all collections...');
    await mongoose.connection.dropDatabase();
    await connectDB();
  }

  // ---- settings ----
  const settings = await BusinessSetting.getSettings();
  if (!settings.address) {
    settings.storeName = 'Retail Store';
    settings.address = '12 Market Road, Kanpur, Uttar Pradesh 208001';
    settings.phone = '9876500000';
    settings.email = 'store@retail.local';
    await settings.save();
  }

  // ---- admin ----
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@retail.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Store Admin', username: 'admin', email: adminEmail, mobile: '9000000001', password: adminPassword, role: 'ADMIN',
    });
    console.log(`[seed] Admin created: ${adminEmail} / ${adminPassword}`);
  } else console.log('[seed] Admin already exists');

  if (MINIMAL || (await Item.countDocuments()) > 0) {
    console.log(MINIMAL ? '[seed] Minimal seed done.' : '[seed] Sample data skipped (products already exist).');
    return;
  }

  // ---- categories ----
  const cats = await Category.insertMany([
    { categoryName: 'Jacket', categoryCode: 'CAT01', description: 'Jackets and outerwear' },
    { categoryName: 'Saree', categoryCode: 'CAT02', description: 'Traditional and designer sarees' },
    { categoryName: 'Shirt', categoryCode: 'CAT03', description: 'Casual and formal shirts' },
    { categoryName: 'Jeans', categoryCode: 'CAT04', description: 'Denim jeans' },
    { categoryName: 'Shoes', categoryCode: 'CAT05', description: 'Footwear' },
  ]);
  const cat = Object.fromEntries(cats.map((c) => [c.categoryCode, c._id]));

  // ---- products (prices in paise) ----
  const products = [
    ['Daniel Jacket', 'D01', 'DAN-JKT-01', 'CAT01', 'Daniel', 1500, 900, 12, 25, ['M', 'L', 'XL'], ['Black', 'Navy']],
    ['Denim Jacket', 'D02', 'DEN-JKT-02', 'CAT01', 'Levi Style', 2200, 1400, 12, 18, ['M', 'L', 'XL'], ['Blue']],
    ['Banarasi Saree', 'S01', 'BAN-SAR-01', 'CAT02', 'Kashi Weaves', 2000, 1200, 5, 30, [], ['Red', 'Maroon', 'Gold']],
    ['Silk Saree', 'S02', 'SLK-SAR-02', 'CAT02', 'Kashi Weaves', 3500, 2200, 5, 15, [], ['Green', 'Pink']],
    ['Formal Shirt', 'SH01', 'FRM-SHT-01', 'CAT03', 'Arrow Line', 900, 500, 12, 40, ['S', 'M', 'L', 'XL'], ['White', 'Light Blue']],
    ['Casual Shirt', 'SH02', 'CAS-SHT-02', 'CAT03', 'Arrow Line', 750, 420, 12, 35, ['S', 'M', 'L', 'XL'], ['Checked', 'Grey']],
    ['Blue Jeans', 'J01', 'BLU-JNS-01', 'CAT04', 'Denim Co', 1400, 800, 12, 3, ['30', '32', '34', '36'], ['Blue']],
    ['Black Jeans', 'J02', 'BLK-JNS-02', 'CAT04', 'Denim Co', 1500, 850, 12, 22, ['30', '32', '34', '36'], ['Black']],
    ['Running Shoes', 'SHO1', 'RUN-SHO-01', 'CAT05', 'Stride', 2800, 1700, 18, 14, ['7', '8', '9', '10'], ['Grey', 'Black']],
    ['Leather Loafers', 'SHO2', 'LTH-SHO-02', 'CAT05', 'Stride', 3200, 2000, 18, 10, ['7', '8', '9', '10'], ['Brown']],
  ];
  const items = [];
  for (const [productName, itemId, sku, code, brand, sell, buy, tax, stock, sizes, colors] of products) {
    items.push(
      await Item.create({
        productName, itemId, sku, category: cat[code], brand,
        description: `${productName} by ${brand}. Quality assured.`,
        sellingPrice: rupees(sell), purchasePrice: rupees(buy), taxRate: tax, stock, minimumStock: 5, sizes, colors,
        // placeholder photos; replace with real ones from Admin > Products
        images: [`https://picsum.photos/seed/${itemId}/600/600`],
      })
    );
  }
  await StockHistory.insertMany(
    items.map((i) => ({ item: i._id, movementType: 'PURCHASE_IN', quantity: i.stock, previousStock: 0, newStock: i.stock, referenceType: 'MANUAL', reason: 'Opening stock', createdBy: admin._id }))
  );

  // ---- sellers + counters ----
  const sellerPassword = process.env.SEED_SELLER_PASSWORD || 'Seller@12345';
  const s1 = await User.create({ name: 'Rahul Seller', username: 'seller1', email: 'seller1@retail.local', mobile: '9000000002', password: sellerPassword, role: 'SELLER' });
  const s2 = await User.create({ name: 'Priya Seller', username: 'seller2', email: 'seller2@retail.local', mobile: '9000000003', password: sellerPassword, role: 'SELLER' });
  const c1 = new Counter({ counterName: 'Main Counter', counterCode: 'C01', location: 'Ground floor, entrance' });
  await assignSeller(c1, s1._id);
  await c1.save();
  const c2 = new Counter({ counterName: 'Counter 2', counterCode: 'C02', location: 'Ground floor, ethnic wear' });
  await assignSeller(c2, s2._id);
  await c2.save();
  await Counter.create({ counterName: 'Counter 3', counterCode: 'C03', location: 'First floor' });

  // ---- offers ----
  const now = new Date();
  const nextYear = new Date(now.getTime() + 365 * 86400000);
  await Offer.create([
    { name: '10% off', couponCode: 'SAVE10', description: '10% off on any order above Rs. 1,000', discountType: 'PERCENTAGE', discountValue: 10, minimumOrderAmount: rupees(1000), maximumDiscount: rupees(1000), startDate: now, endDate: nextYear },
    { name: 'Flat Rs. 200 off', couponCode: 'SAVE200', description: 'Flat Rs. 200 off on orders above Rs. 2,000', discountType: 'FIXED', discountValue: rupees(200), minimumOrderAmount: rupees(2000), startDate: now, endDate: nextYear },
  ]);

  console.log('[seed] Sample data created: 5 categories, 10 products, 2 sellers, 3 counters, 2 coupons.');
  console.log(`[seed] Sellers: seller1@retail.local / seller2@retail.local  password: ${sellerPassword}`);
}

seed()
  .then(() => mongoose.disconnect())
  .then(() => {
    console.log('[seed] Done.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  });

module.exports = { config };
