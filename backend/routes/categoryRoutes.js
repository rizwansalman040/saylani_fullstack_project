const express = require('express');
const router = express.Router();
const { getCategories, createCategory, deleteCategory } = require('../controllers/categoryController');
const { protectAdmin } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// Public route: Anyone can view categories
router.get('/', getCategories);

// Admin-only routes: Must be logged in AND have 'admin' role
// We use upload.single('image') so Cloudinary can intercept the photo upload
const uploadCategoryImage = upload.single('image');
router.post('/', protectAdmin, (req, res, next) => {
    uploadCategoryImage(req, res, error => {
        if (error) return res.status(422).json({ message: 'Could not upload the category image. Choose a JPG, PNG, or WebP image and try again.' });
        next();
    });
}, createCategory);
router.delete('/:id', protectAdmin, deleteCategory);

module.exports = router;
