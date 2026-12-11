const express = require('express');
const router = express.Router();
const { placeOrder, getMyOrders, getAllOrders, updateOrderStatus } = require('../controllers/orderController');

// Import middleware from the new dedicated file
const { protectUser, protectAdmin } = require('../middleware/authMiddleware');

router.post('/', protectUser, placeOrder);
router.get('/myorders', protectUser, getMyOrders);

router.get('/all', protectAdmin, getAllOrders);

// Recommendation: Changed router.put to router.patch for partial updates
router.patch('/:id/status', protectAdmin, updateOrderStatus);

module.exports = router;
