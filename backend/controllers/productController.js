const Product = require('../models/Product');

// CREATE: Add a new product (Admin)
const createProduct = async (req, res) => {
    try {
        const product = await Product.create(req.body);
        res.status(201).json(product);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// READ: Get all products (User & Admin)
const getProducts = async (req, res) => {
    try {
        if (req.query.view === 'catalog') {
            const products = await Product.find().select('name price category imageUrl').lean();
            res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
            return res.json(products);
        }
        const products = await Product.find().lean();
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// UPDATE: Edit an existing product by its ID (Admin)
const updateProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(req.params.id, req.body, { 
            new: true, // Returns the updated document
            runValidators: true // Ensures the new data matches your schema
        });
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json(product);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// DELETE: Remove a product by its ID (Admin)
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct
};
