const Order = require('../models/Order');
const Product = require('../models/Product');
const mongoose = require('mongoose');

const cancellationWindowMs = 2 * 60 * 60 * 1000;

const placeOrder = async (req, res) => {
    try {
        const { orderItems, paymentMethod, delivery, checkoutId, expectedTotal } = req.body;
        if (paymentMethod !== 'cash_on_delivery' || !delivery ||
            !['fullName', 'phone', 'postalCode', 'address'].every(field => typeof delivery[field] === 'string')) {
            return res.status(400).json({ message: 'Enter the delivery details and select cash on delivery.' });
        }
        if (delivery.email !== undefined && typeof delivery.email !== 'string') {
            return res.status(400).json({ message: 'Enter a valid email address.' });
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
            delivery: { ...delivery, phone: delivery.phone.replace(/[\s()-]/g, ''), email: delivery.email?.trim() || undefined }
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
            if (error.errors['delivery.email']) return res.status(400).json({ message: 'Enter a valid email address.' });
            return res.status(400).json({ message: 'Enter a full name, Pakistani phone number, five-digit postal code and full address.' });
        }
        res.status(500).json({ message: 'Failed to place order' });
    }
};

const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
        const now = Date.now();
        res.set('Cache-Control', 'private, no-store').json(orders.map(order => {
            const placedAt = order.createdAt?.getTime();
            const deadline = placedAt + cancellationWindowMs;
            return {
                ...order,
                cancellableUntil: order.status === 'Pending' && placedAt <= now && deadline > now ? new Date(deadline) : null
            };
        }));
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
    }
};

const cancelMyOrder = async (req, res, next) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid order ID' });

    try {
        const now = new Date();
        const ownedOrder = { _id: id, user: req.user._id };
        const order = await Order.findOneAndUpdate({
            ...ownedOrder,
            status: 'Pending',
            createdAt: { $gt: new Date(now.getTime() - cancellationWindowMs), $lte: now }
        }, { $set: { status: 'Cancelled', cancelledByCustomerAt: now } }, { new: true }).lean();

        if (order) return res.json({ ...order, cancellableUntil: null });
        const existing = await Order.findOne(ownedOrder).lean();
        if (!existing) return res.status(404).json({ message: 'Order not found' });
        if (existing.cancelledByCustomerAt) return res.json({ ...existing, cancellableUntil: null });
        return res.status(409).json({ message: 'Only pending orders can be cancelled within two hours of submission.' });
    } catch (error) {
        next(error);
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

        if (!Order.orderStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status value provided' });
        }

        const updatedOrder = await Order.findOneAndUpdate({
            _id: id,
            cancelledByCustomerAt: { $exists: false }
        }, { $set: { status } }, { new: true });
        if (!updatedOrder) {
            if (await Order.exists({ _id: id })) {
                return res.status(409).json({ message: 'The customer has already cancelled this order.' });
            }
            return res.status(404).json({ message: 'Order not found' });
        }
        res.status(200).json(updatedOrder);
    } catch (error) {
        res.status(500).json({ message: 'Failed to update order status', error: error.message });
    }
};

module.exports = { placeOrder, getMyOrders, cancelMyOrder, getAllOrders, updateOrderStatus };
