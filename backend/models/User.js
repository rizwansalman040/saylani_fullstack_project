const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['customer', 'admin'],
        default: 'customer'
    },
    accountStatus: {
        type: String,
        enum: ['pending', 'approved', 'blocked'],
        default: 'approved'
    },
    sessionVersion: { type: Number, default: 0 },
    // New fields for Profile Management
    profileImage: {
        type: String,
        default: ''
    },
    description: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
