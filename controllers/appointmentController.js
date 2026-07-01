const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const { logActivity } = require('../middleware/logMiddleware');

// @desc    Get all appointments with populate
// @route   GET /api/appointments
// @access  Private
const getAppointments = async (req, res, next) => {
  try {
    const search = req.query.search || '';
    const status = req.query.status || '';
    const date = req.query.date || '';

    let query = {};

    if (status) {
      query.status = status;
    }

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      query.appointmentDate = {
        $gte: startOfDay,
        $lte: endOfDay
      };
    }

    let appointments = await Appointment.find(query)
      .populate('patient')
      .populate('doctor')
      .sort({ appointmentDate: 1, appointmentTime: 1 });

    // Apply search filter on populated fields manually if search is present
    if (search) {
      const searchLower = search.toLowerCase();
      appointments = appointments.filter(appt => {
        const patientMatch = appt.patient && appt.patient.fullName.toLowerCase().includes(searchLower);
        const doctorMatch = appt.doctor && appt.doctor.name.toLowerCase().includes(searchLower);
        const reasonMatch = appt.reason && appt.reason.toLowerCase().includes(searchLower);
        return patientMatch || doctorMatch || reasonMatch;
      });
    }

    res.json(appointments);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
// @access  Private
const getAppointmentById = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('doctor');

    if (!appointment) {
      res.status(404);
      throw new Error('Appointment not found');
    }

    res.json(appointment);
  } catch (error) {
    next(error);
  }
};

// @desc    Book a new appointment
// @route   POST /api/appointments
// @access  Private
const bookAppointment = async (req, res, next) => {
  try {
    const { patient, doctor, appointmentDate, appointmentTime, reason } = req.body;

    if (!patient || !doctor || !appointmentDate || !appointmentTime || !reason) {
      res.status(400);
      throw new Error('Please fill in all required fields');
    }

    // Verify patient and doctor exist
    const patientExists = await Patient.findById(patient);
    if (!patientExists) {
      res.status(404);
      throw new Error('Patient not found');
    }

    const doctorExists = await Doctor.findById(doctor);
    if (!doctorExists) {
      res.status(404);
      throw new Error('Doctor not found');
    }

    const appointment = await Appointment.create({
      patient,
      doctor,
      appointmentDate,
      appointmentTime,
      reason,
      status: 'Scheduled'
    });

    // Populate for response
    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('patient')
      .populate('doctor');

    await logActivity(
      'Appointment Booked',
      `Booked appointment for ${patientExists.fullName} with Dr. ${doctorExists.name} on ${new Date(appointmentDate).toLocaleDateString()} at ${appointmentTime}.`
    );

    res.status(201).json(populatedAppointment);
  } catch (error) {
    next(error);
  }
};

// @desc    Update appointment details or status
// @route   PUT /api/appointments/:id
// @access  Private
const updateAppointment = async (req, res, next) => {
  try {
    const { appointmentDate, appointmentTime, reason, status } = req.body;

    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('doctor');

    if (!appointment) {
      res.status(404);
      throw new Error('Appointment not found');
    }

    const oldStatus = appointment.status;

    appointment.appointmentDate = appointmentDate || appointment.appointmentDate;
    appointment.appointmentTime = appointmentTime || appointment.appointmentTime;
    appointment.reason = reason || appointment.reason;
    appointment.status = status || appointment.status;

    const updatedAppointment = await appointment.save();

    let logMessage = `Updated appointment details for ${appointment.patient.fullName} with Dr. ${appointment.doctor.name}.`;
    if (oldStatus !== status) {
      logMessage = `Changed appointment status to '${status}' for patient ${appointment.patient.fullName} with Dr. ${appointment.doctor.name}.`;
    }

    await logActivity('Appointment Updated', logMessage);

    res.json(updatedAppointment);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/Cancel an appointment
// @route   DELETE /api/appointments/:id
// @access  Private
const deleteAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient')
      .populate('doctor');

    if (!appointment) {
      res.status(404);
      throw new Error('Appointment not found');
    }

    const patientName = appointment.patient ? appointment.patient.fullName : 'Unknown';
    const doctorName = appointment.doctor ? appointment.doctor.name : 'Unknown';

    await Appointment.deleteOne({ _id: appointment._id });

    await logActivity(
      'Appointment Cancelled',
      `Cancelled appointment for patient ${patientName} with Dr. ${doctorName}.`
    );

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAppointments,
  getAppointmentById,
  bookAppointment,
  updateAppointment,
  deleteAppointment
};
