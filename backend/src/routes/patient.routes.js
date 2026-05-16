const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const {
  searchDoctors,
  getDoctorProfile,
  bookAppointment,
  getMyAppointments,
  getAppointmentDetails,
  getLiveQueue,
  cancelAppointment,
  getProfile,
  updateProfile,
} = require('../controllers/patient.controller');
const { validate, bookAppointmentSchema } = require('../validators/appointment.validator');

// Public routes (no auth needed for doctor search)
router.get('/doctors', searchDoctors);
router.get('/doctors/:id', getDoctorProfile);

// Protected patient routes
router.use(authenticate);

router.post('/appointments', authorize('PATIENT'), validate(bookAppointmentSchema), bookAppointment);
router.get('/appointments', authorize('PATIENT'), getMyAppointments);
router.get('/appointments/:id', authorize('PATIENT'), getAppointmentDetails);
router.get('/queue/:appointmentId', authorize('PATIENT'), getLiveQueue);
router.patch('/appointments/:id/cancel', authorize('PATIENT'), cancelAppointment);
router.get('/profile', authorize('PATIENT'), getProfile);
router.patch('/profile', authorize('PATIENT'), updateProfile);

module.exports = router;
