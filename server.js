require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/errorMiddleware');

// Route imports
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const activityRoutes = require('./routes/activityRoutes');

// Models for seeding
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const Settings = require('./models/Settings');
const ActivityLog = require('./models/ActivityLog');

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/activity', activityRoutes);

// Root Endpoint
app.get('/', (req, res) => {
  res.send('Princy HMS API is running...');
});

// Error handling middleware
app.use(errorHandler);

// Database Seeding Logic
const seedDatabase = async () => {
  try {
    // 1. Seed Settings if empty
    const settingsCount = await Settings.countDocuments();
    if (settingsCount === 0) {
      await Settings.create({});
      console.log('Default settings seeded.');
    }

    // 2. Seed Doctors if empty
    const doctorCount = await Doctor.countDocuments();
    let seededDoctors = [];
    if (doctorCount === 0) {
      const mockDoctors = [
        {
          name: 'Dr. Sarah Connor',
          specialisation: 'Cardiology',
          qualification: 'MD, DM (Cardiology)',
          phoneNumber: '+1 (555) 019-8833',
          email: 'sarah.connor@princyhospital.com',
          experience: 12,
          availableStatus: true
        },
        {
          name: 'Dr. John Watson',
          specialisation: 'General Medicine',
          qualification: 'MBBS, MD',
          phoneNumber: '+1 (555) 012-7744',
          email: 'john.watson@princyhospital.com',
          experience: 8,
          availableStatus: true
        },
        {
          name: 'Dr. Gregory House',
          specialisation: 'Neurology',
          qualification: 'MD, PhD',
          phoneNumber: '+1 (555) 015-9922',
          email: 'gregory.house@princyhospital.com',
          experience: 20,
          availableStatus: false
        },
        {
          name: 'Dr. Elizabeth Blackwell',
          specialisation: 'Pediatrics',
          qualification: 'MD (Pediatrics)',
          phoneNumber: '+1 (555) 018-3388',
          email: 'elizabeth.b@princyhospital.com',
          experience: 15,
          availableStatus: true
        }
      ];
      seededDoctors = await Doctor.insertMany(mockDoctors);
      console.log('Mock doctors seeded.');
    } else {
      seededDoctors = await Doctor.find();
    }

    // 3. Seed Patients if empty
    const patientCount = await Patient.countDocuments();
    let seededPatients = [];
    if (patientCount === 0) {
      const mockPatients = [
        {
          fullName: 'Alice Smith',
          age: 28,
          gender: 'Female',
          phoneNumber: '+1 (555) 123-4567',
          bloodGroup: 'O+',
          address: '456 Elm St, Metro City'
        },
        {
          fullName: 'Robert Miller',
          age: 45,
          gender: 'Male',
          phoneNumber: '+1 (555) 987-6543',
          bloodGroup: 'A-',
          address: '789 Oak Ave, Greenfield'
        },
        {
          fullName: 'Emily Davis',
          age: 62,
          gender: 'Female',
          phoneNumber: '+1 (555) 456-7890',
          bloodGroup: 'B+',
          address: '101 Pine Rd, Riverdale'
        },
        {
          fullName: 'James Wilson',
          age: 35,
          gender: 'Male',
          phoneNumber: '+1 (555) 321-7654',
          bloodGroup: 'AB+',
          address: '222 Maple Ln, Lakeshore'
        }
      ];
      seededPatients = await Patient.insertMany(mockPatients);
      console.log('Mock patients seeded.');
    } else {
      seededPatients = await Patient.find();
    }

    // 4. Seed Appointments if empty
    const appointmentCount = await Appointment.countDocuments();
    if (appointmentCount === 0 && seededDoctors.length > 0 && seededPatients.length > 0) {
      const today = new Date();
      
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const mockAppointments = [
        {
          patient: seededPatients[0]._id,
          doctor: seededDoctors[0]._id, // Dr. Sarah Connor
          appointmentDate: yesterday,
          appointmentTime: '10:00 AM',
          reason: 'Routine cardiovascular checkup',
          status: 'Completed'
        },
        {
          patient: seededPatients[1]._id,
          doctor: seededDoctors[1]._id, // Dr. John Watson
          appointmentDate: today,
          appointmentTime: '11:30 AM',
          reason: 'Persistent fever and cough',
          status: 'Scheduled'
        },
        {
          patient: seededPatients[2]._id,
          doctor: seededDoctors[3]._id, // Dr. Elizabeth Blackwell
          appointmentDate: today,
          appointmentTime: '02:00 PM',
          reason: 'Childhood vaccination check',
          status: 'Scheduled'
        },
        {
          patient: seededPatients[3]._id,
          doctor: seededDoctors[0]._id, // Dr. Sarah Connor
          appointmentDate: tomorrow,
          appointmentTime: '09:00 AM',
          reason: 'Post-surgery follow-up',
          status: 'Scheduled'
        }
      ];
      await Appointment.insertMany(mockAppointments);
      
      // Also seed an initial Activity Log
      await ActivityLog.create({
        user: 'system',
        action: 'Database Initialized',
        details: 'System database seeded with default admin settings and mock data.'
      });

      console.log('Mock appointments and activity logs seeded.');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
};

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  // Run seeder
  await seedDatabase();
});
