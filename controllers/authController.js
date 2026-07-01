const jwt = require('jsonwebtoken');

// @desc    Admin login
// @route   POST /api/auth/login
// @access  Public
const loginAdmin = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  // Check credentials against the default admin
  if (username === 'admin' && password === 'admin123') {
    const token = jwt.sign(
      { id: 'admin', username: 'admin' },
      process.env.JWT_SECRET || 'princy_hospital_management_system_secure_jwt_secret_key_2026',
      { expiresIn: '30d' }
    );

    return res.json({
      _id: 'admin',
      username: 'admin',
      token
    });
  } else {
    return res.status(401).json({ message: 'Invalid admin credentials' });
  }
};

// @desc    Get current admin profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  res.json({
    _id: 'admin',
    username: 'admin',
    role: 'Administrator'
  });
};

module.exports = {
  loginAdmin,
  getProfile
};
