const Order = require('../models/Order');
const Product = require('../models/Product');
const mongoose = require('mongoose');

const placeOrder = async (req, res) => {
    try {
        const { orderItems, paymentMethod, delivery, checkoutId, expectedTotal } = req.body;
        if (paymentMethod !== 'cash_on_delivery' || !delivery ||
            !['fullName', 'phone', 'postalCode', 'address'].every(field => typeof delivery[field] === 'string')) {
            return res.status(400).json({ message: 'Enter the delivery details and select cash on delivery.' });
        }
        if (!mongoose.isObjectIdOrHexString(checkoutId) || !Array.isArray(orderItems) ||
            !orderItems.length || orderItems.length > 100 ||
            orderItems.some(item => !mongoose.isObjectIdOrHexString(item?.product))) {
            return res.status(400).json({ message: 'Your cart must contain 1 to 100 valid items.' });
        }

        const existing = await Order.findOne({ _id: checkoutId, user: req.user._id });
        if (existing) return res.status(200).json(existing);
        const ids = orderItems.map(item => item.product.toLowerCase());
        const products = await Product.find({ _id: { $in: [...new Set(ids)] } }).select('name price').lean();
        const byId = new Map(products.map(product => [String(product._id), product]));
        if (ids.some(id => !byId.has(id))) {
            return res.status(409).json({ message: 'An item is no longer available. Remove it from your cart and try again.' });
        }
        const items = ids.map(id => {
            const { _id, name, price } = byId.get(id);
            return { product: _id, name, price };
        });
        const totalPrice = items.reduce((sum, item) => sum + Math.round(item.price * 100), 0) / 100;
        if (totalPrice !== expectedTotal) {
            return res.status(409).json({ message: 'Prices have changed. Review the updated total before placing your order.', items });
        }
        const order = new Order({
            _id: checkoutId,
            user: req.user._id,
            customerName: req.user.username,
            orderItems: items,
            totalPrice,
            paymentMethod,
            delivery: { ...delivery, phone: delivery.phone.replace(/[\s()-]/g, '') }
        });

        try {
            return res.status(201).json(await order.save());
        } catch (error) {
            if (error.code !== 11000) throw error;
            const duplicate = await Order.findOne({ _id: checkoutId, user: req.user._id });
            if (duplicate) return res.status(200).json(duplicate);
            return res.status(409).json({ message: 'Checkout reference already used. Update your cart and try again.' });
        }
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Enter a full name, Pakistani phone number, five-digit postal code and full address.' });
        }
        res.status(500).json({ message: 'Failed to place order' });
    }
};

const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
    }
};

const getAllOrders = async (req, res) => {
    try {
        const page = Math.max(1, Math.min(100000, parseInt(req.query.page, 10) || 1));
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 50));
        const skip = (page - 1) * limit;

        const orders = await Order.find({})
            .populate('user', 'username')
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limit + 1).lean();

        res.set('X-Has-More', String(orders.length > limit)).status(200).json(orders.slice(0, limit));
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch all orders', error: error.message });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        // Recommendation: MongoDB ID Validation
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid Order ID format' });
        }

        // Recommendation: Status Enum Validation
        const allowedStatuses = ['Pending', 'On the way', 'Delivered', 'Cancelled'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status value provided' });
        }

        const order = await Order.findById(id);
        if (!order) return res.status(404).json({ message: 'Order not found' });

        order.status = status;
        const updatedOrder = await order.save();
        res.status(200).json(updatedOrder);
    } catch (error) {
        res.status(500).json({ message: 'Failed to update order status', error: error.message });
    }
};

module.exports = { placeOrder, getMyOrders, getAllOrders, updateOrderStatus };
