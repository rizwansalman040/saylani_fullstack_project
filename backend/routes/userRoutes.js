const express = require('express');
const router = express.Router();
const { registerUser, loginUser, logoutUser, verifyUser, listCustomers, updateCustomerStatus, deleteCustomer } = require('../controllers/userAuthController');
const { protectUser, protectAdmin } = require('../middleware/authMiddleware');

// Customer Authentication Routes
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/verify', protectUser, verifyUser);
router.get('/', protectAdmin, listCustomers);
router.patch('/:id/status', protectAdmin, updateCustomerStatus);
router.delete('/:id', protectAdmin, deleteCustomer);

module.exports = router;
