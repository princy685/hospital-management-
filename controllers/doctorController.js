const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { logActivity } = require('../middleware/logMiddleware');

// @desc    Get all doctors with search, specialization, and availability filters
// @route   GET /api/doctors
// @access  Private
const getDoctors = async (req, res, next) => {
  try {
    const search = req.query.search || '';
    const specialisation = req.query.specialisation || '';
    const status = req.query.status || '';

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { qualification: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (specialisation) {
      query.specialisation = specialisation;
    }

    if (status) {
      query.availableStatus = status === 'Available';
    }

    const doctors = await Doctor.find(query).sort({ name: 1 });

    res.json(doctors);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single doctor by ID
// @route   GET /api/doctors/:id
// @access  Private
const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      res.status(404);
      throw new Error('Doctor not found');
    }

    res.json(doctor);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new doctor
// @route   POST /api/doctors
// @access  Private
const createDoctor = async (req, res, next) => {
  try {
    const { name, specialisation, qualification, phoneNumber, email, experience, availableStatus } = req.body;

    if (!name || !specialisation || !qualification || !phoneNumber || !email || experience === undefined) {
      res.status(400);
      throw new Error('Please fill in all required fields');
    }

    // Check if email already exists
    const emailExists = await Doctor.findOne({ email });
    if (emailExists) {
      res.status(400);
      throw new Error('Doctor with this email address already exists');
    }

    const doctor = await Doctor.create({
      name,
      specialisation,
      qualification,
      phoneNumber,
      email,
      experience,
      availableStatus: availableStatus !== undefined ? availableStatus : true
    });

    await logActivity('Doctor Added', `Dr. ${name} (${specialisation}) added to the roster.`);

    res.status(201).json(doctor);
  } catch (error) {
    next(error);
  }
};

// @desc    Update doctor details
// @route   PUT /api/doctors/:id
// @access  Private
const updateDoctor = async (req, res, next) => {
  try {
    const { name, specialisation, qualification, phoneNumber, email, experience, availableStatus } = req.body;

    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      res.status(404);
      throw new Error('Doctor not found');
    }

    // Check email uniqueness if email is changed
    if (email && email !== doctor.email) {
      const emailExists = await Doctor.findOne({ email });
      if (emailExists) {
        res.status(400);
        throw new Error('Doctor with this email address already exists');
      }
    }

    doctor.name = name || doctor.name;
    doctor.specialisation = specialisation || doctor.specialisation;
    doctor.qualification = qualification || doctor.qualification;
    doctor.phoneNumber = phoneNumber || doctor.phoneNumber;
    doctor.email = email || doctor.email;
    doctor.experience = experience !== undefined ? experience : doctor.experience;
    doctor.availableStatus = availableStatus !== undefined ? availableStatus : doctor.availableStatus;

    const updatedDoctor = await doctor.save();

    await logActivity('Doctor Updated', `Updated details for Dr. ${doctor.name}.`);

    res.json(updatedDoctor);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a doctor
// @route   DELETE /api/doctors/:id
// @access  Private
const deleteDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      res.status(404);
      throw new Error('Doctor not found');
    }

    const doctorName = doctor.name;

    // Delete associated appointments
    await Appointment.deleteMany({ doctor: doctor._id });

    // Delete the doctor
    await Doctor.deleteOne({ _id: doctor._id });

    await logActivity('Doctor Removed', `Removed Dr. ${doctorName} and cancelled all pending appointments.`);

    res.json({ message: 'Doctor removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor
};
