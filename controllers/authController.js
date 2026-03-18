const Admin = require('../models/Admin');
const jwt = require('jsonwebtoken');

const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET || 'rairoyals_secret_key',
      { expiresIn: '1d' }
    );

    res.json({
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        role: admin.role
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const setupFirstAdmin = async (req, res) => {
  try {
    const adminExists = await Admin.findOne({ username: 'admin' });
    if (adminExists) {
      return res.status(400).json({ message: 'Admin account already exists.' });
    }

    const admin = new Admin({
      username: 'admin',
      password: 'adminpassword123',
      role: 'superadmin'
    });

    await admin.save();
    res.json({ 
      message: '✅ Success! Admin account created.',
      credentials: {
        username: 'admin',
        password: 'adminpassword123'
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Setup error', error: err.message });
  }
};

module.exports = { login, setupFirstAdmin };
