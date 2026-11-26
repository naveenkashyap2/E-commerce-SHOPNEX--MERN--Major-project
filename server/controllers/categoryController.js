const Category = require('../models/Category');
const Item = require('../models/Item');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created, paginated } = require('../utils/response');
const { escapeRegex, parsePagination, pick } = require('../utils/helpers');
const { uploadImage } = require('../config/cloudinary');

const FIELDS = ['categoryName', 'categoryCode', 'description'];

exports.createCategory = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  if (req.file) data.image = (await uploadImage(req.file, 'categories')).url;
  const category = await Category.create(data);
  return created(res, { category }, 'Category created successfully');
});

exports.listCategories = asyncHandler(async (req, res) => {
  const isAdmin = req.user && req.user.role === 'ADMIN';
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 200 });
  const filter = {};
  if (!isAdmin) filter.status = 'ACTIVE';
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ categoryName: rx }, { categoryCode: rx }];
  }
  const [rows, total] = await Promise.all([
    Category.find(filter).sort({ categoryCode: 1 }).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);

  const counts = await Item.aggregate([
    { $match: { category: { $in: rows.map((c) => c._id) }, status: { $ne: 'ARCHIVED' } } },
    { $group: { _id: '$category', n: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  const items = rows.map((c) => ({ ...c, productCount: countMap.get(String(c._id)) || 0 }));
  return paginated(res, items, { page, limit, total });
});

exports.getCategory = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (!(req.user && req.user.role === 'ADMIN')) filter.status = 'ACTIVE';
  const category = await Category.findOne(filter);
  if (!category) throw new ApiError(404, 'Category not found');
  return ok(res, { category });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  Object.assign(category, pick(req.body, FIELDS));
  if (req.file) category.image = (await uploadImage(req.file, 'categories')).url;
  await category.save();
  return ok(res, { category }, 'Category updated successfully');
});

exports.setCategoryStatus = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  category.status = req.body.status;
  await category.save();
  return ok(res, { category }, `Category ${category.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const products = await Item.countDocuments({ category: category._id });
  if (products > 0) {
    throw new ApiError(409, `This category has ${products} product(s) and cannot be deleted. Deactivate it instead.`);
  }
  await category.deleteOne();
  return ok(res, {}, 'Category deleted successfully');
});
