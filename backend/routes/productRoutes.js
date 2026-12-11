const express = require('express');
const router = express.Router();
const { protectAdmin } = require('../middleware/authMiddleware');
const { 
    createProduct, 
    getProducts, 
    updateProduct, 
    deleteProduct 
} = require('../controllers/productController');

// Route for /api/products
router.route('/')
    .get(getProducts)     // User & Admin: Read all products
    .post(protectAdmin, createProduct); // Admin: Create a product

// Route for /api/products/:id (targeting a specific product by its ID)
router.route('/:id')
    .put(protectAdmin, updateProduct)
    .delete(protectAdmin, deleteProduct);

module.exports = router;
