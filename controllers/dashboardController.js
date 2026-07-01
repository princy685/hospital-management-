const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

// @desc    Get dashboard metrics and analytics
// @route   GET /api/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const totalPatients = await Patient.countDocuments();
    const totalDoctors = await Doctor.countDocuments();
    const totalAppointments = await Appointment.countDocuments();
    const completedAppointments = await Appointment.countDocuments({ status: 'Completed' });

    // Today's appointments count
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const todaysAppointments = await Appointment.countDocuments({
      appointmentDate: { $gte: startOfToday, $lte: endOfToday }
    });

    // Recent items (last 5)
    const recentPatients = await Patient.find().sort({ createdAt: -1 }).limit(5);
    const recentDoctors = await Doctor.find().sort({ createdAt: -1 }).limit(5);

    // Dynamic Roster for today
    const todaysRoster = await Appointment.find({
      appointmentDate: { $gte: startOfToday, $lte: endOfToday }
    })
      .populate('patient')
      .populate('doctor')
      .sort({ appointmentTime: 1 });

    // Specialisation chart data (Doctors per specialization)
    const specialisationStats = await Doctor.aggregate([
      { $group: { _id: '$specialisation', count: { $sum: 1 } } },
      { $project: { name: '$_id', value: '$count', _id: 0 } }
    ]);

    // Monthly appointment trend (last 6 months)
    const monthlyStats = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const year = date.getFullYear();
      const month = date.getMonth();

      const startOfMonth = new Date(year, month, 1);
      const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

      const scheduledCount = await Appointment.countDocuments({
        appointmentDate: { $gte: startOfMonth, $lte: endOfMonth },
        status: 'Scheduled'
      });

      const completedCount = await Appointment.countDocuments({
        appointmentDate: { $gte: startOfMonth, $lte: endOfMonth },
        status: 'Completed'
      });

      const monthName = date.toLocaleString('default', { month: 'short' });

      monthlyStats.push({
        month: `${monthName} ${year}`,
        Scheduled: scheduledCount,
        Completed: completedCount,
        Total: scheduledCount + completedCount
      });
    }

    res.json({
      summary: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        completedAppointments,
        todaysAppointments
      },
      recentPatients,
      recentDoctors,
      todaysRoster,
      specialisationStats,
      monthlyStats
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats
};
