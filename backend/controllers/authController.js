const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const seedAdmin = async () => {
    try {
        const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = process.env;
        if (!username || !password) return;

        const adminExists = await Admin.findOne({ username });
        if (!adminExists) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            await Admin.create({ username, password: hashedPassword });
            console.log('Admin account securely seeded in database.');
        } else {
            console.log('Admin account already exists in database.');
        }
    } catch (error) {
        console.error('Error seeding admin:', error);
    }
};

const loginAdmin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const admin = await Admin.findOne({ username });
        if (!admin) return res.status(401).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: admin._id, role: 'admin' }, process.env.JWT_SECRET, {
            audience: 'store-admin',
            expiresIn: '1h'
        });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', 
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 3600000 
        });

        res.status(200).json({ message: 'Logged in successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const verifyAdmin = (req, res) => {
    res.status(200).json({ message: 'Authenticated', authenticated: true });
};

const logoutAdmin = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
    });
    res.status(200).json({ message: 'Logged out' });
};

// THIS LINE IS CRITICAL - It shares the functions with authRoutes
module.exports = { seedAdmin, loginAdmin, verifyAdmin, logoutAdmin };
