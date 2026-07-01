const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const { logActivity } = require('../middleware/logMiddleware');

// @desc    Get all patients with pagination, search, and sorting
// @route   GET /api/patients
// @access  Private
const getPatients = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const bloodGroup = req.query.bloodGroup || '';
    const gender = req.query.gender || '';

    const query = {};

    // Apply search query (fuzzy name, phone)
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } }
      ];
    }

    // Apply filters
    if (bloodGroup) {
      query.bloodGroup = bloodGroup;
    }
    if (gender) {
      query.gender = gender;
    }

    const skipIndex = (page - 1) * limit;

    const total = await Patient.countDocuments(query);
    const patients = await Patient.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skipIndex);

    res.json({
      patients,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single patient by ID
// @route   GET /api/patients/:id
// @access  Private
const getPatientById = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      res.status(404);
      throw new Error('Patient not found');
    }

    // Fetch patient appointments too
    const appointments = await Appointment.find({ patient: patient._id })
      .populate('doctor')
      .sort({ appointmentDate: -1 });

    res.json({
      patient,
      appointments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new patient
// @route   POST /api/patients
// @access  Private
const createPatient = async (req, res, next) => {
  try {
    const { fullName, age, gender, phoneNumber, bloodGroup, address } = req.body;

    if (!fullName || !age || !gender || !phoneNumber || !bloodGroup || !address) {
      res.status(400);
      throw new Error('Please fill in all required fields');
    }

    const patient = await Patient.create({
      fullName,
      age,
      gender,
      phoneNumber,
      bloodGroup,
      address
    });

    await logActivity('Patient Registered', `Patient ${fullName} (Age: ${age}) registered successfully.`);

    res.status(201).json(patient);
  } catch (error) {
    next(error);
  }
};

// @desc    Update patient details
// @route   PUT /api/patients/:id
// @access  Private
const updatePatient = async (req, res, next) => {
  try {
    const { fullName, age, gender, phoneNumber, bloodGroup, address } = req.body;

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      res.status(404);
      throw new Error('Patient not found');
    }

    patient.fullName = fullName || patient.fullName;
    patient.age = age !== undefined ? age : patient.age;
    patient.gender = gender || patient.gender;
    patient.phoneNumber = phoneNumber || patient.phoneNumber;
    patient.bloodGroup = bloodGroup || patient.bloodGroup;
    patient.address = address || patient.address;

    const updatedPatient = await patient.save();

    await logActivity('Patient Updated', `Patient profile updated for ${patient.fullName}.`);

    res.json(updatedPatient);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a patient
// @route   DELETE /api/patients/:id
// @access  Private
const deletePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      res.status(404);
      throw new Error('Patient not found');
    }

    const patientName = patient.fullName;

    // Delete associated appointments
    await Appointment.deleteMany({ patient: patient._id });

    // Delete the patient
    await Patient.deleteOne({ _id: patient._id });

    await logActivity('Patient Deleted', `Deleted patient ${patientName} and all associated appointments.`);

    res.json({ message: 'Patient removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient
};
