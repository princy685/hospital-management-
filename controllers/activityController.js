const ActivityLog = require('../models/ActivityLog');

// @desc    Get activity logs (last 50 items)
// @route   GET /api/activity
// @access  Private
const getActivityLogs = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find()
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getActivityLogs
};
