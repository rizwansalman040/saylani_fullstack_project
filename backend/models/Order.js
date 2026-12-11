const mongoose = require('mongoose');

const orderStatuses = ['Pending', 'Under review', 'On the way', 'Delivered', 'Cancelled'];

const deliverySchema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    phone: { type: String, required: true, trim: true, match: /^(?:\+92|0)\d{10}$/ },
    email: { type: String, trim: true, maxlength: 254, match: /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/ },
    postalCode: { type: String, required: true, trim: true, match: /^\d{5}$/ },
    address: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    customerName: String,
    cancelledByCustomerAt: Date,
    paymentMethod: { type: String, enum: ['cash_on_delivery'] },
    delivery: deliverySchema,
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    orderItems: [
        {
            name: { type: String, required: true },
            price: { type: Number, required: true },
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Product',
                required: true
            }
        }
    ],
    totalPrice: {
        type: Number,
        required: true,
        default: 0.0
    },
    status: {
        type: String,
        required: true,
        enum: orderStatuses,
        default: 'Pending'
    }
}, {
    timestamps: true
});

orderSchema.index({ createdAt: -1, _id: -1 });
orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.orderStatuses = orderStatuses;
