const Settings = require('../models/Settings');
const { logActivity } = require('../middleware/logMiddleware');

// @desc    Get hospital settings
// @route   GET /api/settings
// @access  Private
const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();

    if (!settings) {
      // Create default settings if not exists
      settings = await Settings.create({});
    }

    res.json(settings);
  } catch (error) {
    next(error);
  }
};

// @desc    Update hospital settings
// @route   PUT /api/settings
// @access  Private
const updateSettings = async (req, res, next) => {
  try {
    const { hospitalName, contactEmail, phoneNumber, address, taxNumber, currency, allowNewRegistrations } = req.body;

    let settings = await Settings.findOne();

    if (!settings) {
      settings = new Settings();
    }

    settings.hospitalName = hospitalName !== undefined ? hospitalName : settings.hospitalName;
    settings.contactEmail = contactEmail !== undefined ? contactEmail : settings.contactEmail;
    settings.phoneNumber = phoneNumber !== undefined ? phoneNumber : settings.phoneNumber;
    settings.address = address !== undefined ? address : settings.address;
    settings.taxNumber = taxNumber !== undefined ? taxNumber : settings.taxNumber;
    settings.currency = currency !== undefined ? currency : settings.currency;
    settings.allowNewRegistrations = allowNewRegistrations !== undefined ? allowNewRegistrations : settings.allowNewRegistrations;

    const updatedSettings = await settings.save();

    await logActivity('Settings Updated', `System settings updated by administrator.`);

    res.json(updatedSettings);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings
};
