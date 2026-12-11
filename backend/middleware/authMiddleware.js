const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protectUser = async (req, res, next) => {
    const token = req.cookies?.userToken;
    if (!token) return res.status(401).json({ message: 'Not authorized, please log in' });
    
    let session;
    try {
        session = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: 'Session expired, please log in again' });
    }
    try {
        req.user = await User.findById(session.id).select('username').lean();
        if (!req.user) return res.status(401).json({ message: 'Customer account no longer exists' });
        next();
    } catch (error) {
        next(error);
    }
};

const protectAdmin = (req, res, next) => {
    try {
        const session = jwt.verify(req.cookies?.token, process.env.JWT_SECRET, { audience: 'store-admin' });
        if (session.role === 'admin') return next();
    } catch {
        // Missing or expired admin session.
    }
    return res.status(401).json({ message: 'Please log in as an administrator' });
};

module.exports = { protectUser, protectAdmin };
