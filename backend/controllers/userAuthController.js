const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { customerAccessError } = require('../middleware/authMiddleware');

const registerUser = async (req, res) => {
    const { username, password } = req.body;
    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) return res.status(400).json({ message: 'Username already taken' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = await User.create({ username, password: hashedPassword, accountStatus: 'pending' });

        res.status(201).json({ message: 'Account created. You can sign in after an administrator approves it.', userId: newUser._id });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const loginUser = async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username });
        if (!user) return res.status(401).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

        const accessError = customerAccessError(user.accountStatus);
        if (accessError) return res.status(403).json({ message: accessError });
        const token = jwt.sign({ id: user._id, role: user.role, version: user.sessionVersion ?? 0 }, process.env.JWT_SECRET, { expiresIn: '24h' });

        res.cookie('userToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 86400000 
        });

        res.status(200).json({ message: 'Logged in successfully', username: user.username });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('userToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
    });
    res.status(200).json({ message: 'Logged out successfully' });
};

const verifyUser = (req, res) => {
    res.set('Cache-Control', 'private, no-store').status(200).json({ username: req.user.username });
};

const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { username, description } = req.body;
        const updateData = {};

        if (username) {
            // Check for Username Collisions before saving
            const existingUser = await User.findOne({ username });
            if (existingUser && existingUser._id.toString() !== req.user.id) {
                return res.status(400).json({ message: 'Username is already taken. Please choose another.' });
            }
            updateData.username = username;
        }
        if (description !== undefined) updateData.description = description;
        
        if (req.file) {
            updateData.profileImage = req.file.path;
        }

        const updatedUser = await User.findByIdAndUpdate(req.user.id, updateData, { new: true }).select('-password');
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Failed to update profile', error: error.message });
    }
};

const listCustomers = async (req, res, next) => {
    try {
        const page = Math.max(1, Math.min(100000, parseInt(req.query.page, 10) || 1));
        const customers = await User.find({ role: { $ne: 'admin' } })
            .select('username createdAt accountStatus').sort({ _id: -1 }).skip((page - 1) * 25).limit(26).lean();
        res.set('X-Has-More', String(customers.length > 25)).json(customers.slice(0, 25));
    } catch (error) {
        next(error);
    }
};

const updateCustomerStatus = async (req, res, next) => {
    const { id } = req.params;
    const { accountStatus } = req.body;
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid customer ID' });
    if (!['approved', 'blocked'].includes(accountStatus)) {
        return res.status(400).json({ message: 'Choose Approved or Blocked.' });
    }
    try {
        const customerFilter = { _id: id, role: { $ne: 'admin' } };
        const update = { $set: { accountStatus } };
        if (accountStatus === 'blocked') update.$inc = { sessionVersion: 1 };

        const customer = await User.findOneAndUpdate({ ...customerFilter, accountStatus: { $ne: accountStatus } },
            update, { new: true, runValidators: true }).select('username createdAt accountStatus').lean()
            ?? await User.findOne(customerFilter).select('username createdAt accountStatus').lean();
        if (!customer) return res.status(404).json({ message: 'Customer not found' });
        res.json(customer);
    } catch (error) {
        next(error);
    }
};

const deleteCustomer = async (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({ message: 'Invalid customer ID' });
    }
    try {
        const customer = await User.findOneAndDelete({ _id: req.params.id, role: { $ne: 'admin' } });
        if (!customer) return res.status(404).json({ message: 'Customer not found' });
        res.sendStatus(204);
    } catch (error) {
        next(error);
    }
};

module.exports = { registerUser, loginUser, logoutUser, verifyUser, getProfile, updateProfile, listCustomers, updateCustomerStatus, deleteCustomer };
