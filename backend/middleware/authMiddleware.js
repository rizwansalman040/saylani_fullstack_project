const jwt = require('jsonwebtoken');
const User = require('../models/User');

function customerAccessError(accountStatus) {
    if (accountStatus === 'pending') return 'Your account is waiting for administrator approval.';
    if (accountStatus === 'blocked') return 'Your account has been blocked.';
    return null;
}

const protectUser = async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const token = req.cookies?.userToken;
    if (!token) return res.status(401).json({ message: 'Not authorized, please log in' });
    
    let session;
    try {
        session = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: 'Session expired, please log in again' });
    }
    try {
        req.user = await User.findById(session.id).select('username accountStatus sessionVersion').lean();
        if (!req.user) return res.status(401).json({ message: 'Customer account no longer exists' });
        const accessError = customerAccessError(req.user.accountStatus);
        if (accessError) return res.status(403).json({ message: accessError });
        if ((session.version ?? 0) !== (req.user.sessionVersion ?? 0)) {
            return res.status(401).json({ message: 'Your session has ended. Please sign in again.' });
        }
        next();
    } catch (error) {
        next(error);
    }
};

const protectAdmin = (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    try {
        const session = jwt.verify(req.cookies?.token, process.env.JWT_SECRET, { audience: 'store-admin' });
        if (session.role === 'admin') return next();
    } catch {
        // Missing or expired admin session.
    }
    return res.status(401).json({ message: 'Please log in as an administrator' });
};

module.exports = { protectUser, protectAdmin, customerAccessError };
