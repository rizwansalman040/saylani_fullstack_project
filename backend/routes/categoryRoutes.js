const express = require('express');
const router = express.Router();
const { getCategories, createCategory, deleteCategory } = require('../controllers/categoryController');
const { protectAdmin } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// Public route: Anyone can view categories
router.get('/', getCategories);

// Admin-only routes: Must be logged in AND have 'admin' role
// We use upload.single('image') so Cloudinary can intercept the photo upload
router.post('/', protectAdmin, upload.single('image'), createCategory);
router.delete('/:id', protectAdmin, deleteCategory);

module.exports = router;
