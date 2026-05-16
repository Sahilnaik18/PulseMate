const prisma = require('../config/database');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const { createAuditLog } = require('../services/audit.service');
const { hashValue } = require('../utils/crypto');

/**
 * POST /api/clinics - Create clinic
 */
const createClinic = async (req, res, next) => {
  try {
    const { name, phone, address, city, latitude, longitude, openingTime, closingTime, description } = req.body;

    const clinic = await prisma.clinic.create({
      data: {
        name,
        phone,
        address,
        city,
        latitude,
        longitude,
        openingTime,
        closingTime,
        description,
        ownerId: req.user.id,
        staff: {
          create: {
            userId: req.user.id,
            role: 'OWNER',
          },
        },
      },
    });

    // Update user role to CLINIC_OWNER if not already
    if (req.user.role !== 'CLINIC_OWNER' && req.user.role !== 'SUPER_ADMIN') {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { role: 'CLINIC_OWNER' },
      });
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'CLINIC_CREATED',
      entityType: 'Clinic',
      entityId: clinic.id,
      ipAddress: req.ip,
    });

    return sendSuccess(res, { clinic }, 'Clinic created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/clinics/my - Get owner's clinics
 */
const getMyClinics = async (req, res, next) => {
  try {
    const clinics = await prisma.clinic.findMany({
      where: { ownerId: req.user.id },
      include: {
        _count: { select: { staff: true, appointments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, { clinics });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/clinics/:id - Get clinic details
 */
const getClinic = async (req, res, next) => {
  try {
    const { id } = req.params;

    const clinic = await prisma.clinic.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, mobile: true, email: true } },
        staff: {
          where: { isActive: true },
          include: {
            user: {
              select: { id: true, name: true, mobile: true, email: true, role: true },
              include: { doctorProfile: true },
            },
          },
        },
        doctorClinics: {
          where: { isActive: true },
          include: {
            doctor: {
              include: {
                user: { select: { id: true, name: true, mobile: true } },
              },
            },
          },
        },
      },
    });

    if (!clinic) {
      return sendError(res, 'Clinic not found', 404);
    }

    return sendSuccess(res, { clinic });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/clinics/:id - Update clinic
 */
const updateClinic = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const existing = await prisma.clinic.findFirst({
      where: { id, ownerId: req.user.role === 'SUPER_ADMIN' ? undefined : req.user.id },
    });

    if (!existing) {
      return sendError(res, 'Clinic not found or access denied', 404);
    }

    const clinic = await prisma.clinic.update({
      where: { id },
      data: req.body,
    });

    return sendSuccess(res, { clinic }, 'Clinic updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/clinics/:id/staff - Add staff to clinic
 */
const addStaff = async (req, res, next) => {
  try {
    const { id: clinicId } = req.params;
    const { mobile, role, name, email, password } = req.body;

    // Verify clinic ownership
    const clinic = await prisma.clinic.findFirst({
      where: {
        id: clinicId,
        ownerId: req.user.role === 'SUPER_ADMIN' ? undefined : req.user.id,
      },
    });

    if (!clinic) {
      return sendError(res, 'Clinic not found or access denied', 404);
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { mobile } });

    if (!user) {
      const staffRole = role === 'DOCTOR' ? 'DOCTOR' : 'RECEPTIONIST';
      const passwordHash = password ? await hashValue(password) : null;

      user = await prisma.user.create({
        data: {
          mobile,
          name,
          email,
          role: staffRole,
          passwordHash,
          ...(role === 'DOCTOR' && {
            doctorProfile: { create: {} },
          }),
        },
      });
    } else {
      // Update role if needed
      const targetRole = role === 'DOCTOR' ? 'DOCTOR' : 'RECEPTIONIST';
      if (user.role === 'PATIENT') {
        await prisma.user.update({
          where: { id: user.id },
          data: { role: targetRole },
        });
        if (role === 'DOCTOR' && !await prisma.doctorProfile.findUnique({ where: { userId: user.id } })) {
          await prisma.doctorProfile.create({ data: { userId: user.id } });
        }
      }
    }

    // Check if already staff
    const existingStaff = await prisma.clinicStaff.findUnique({
      where: { clinicId_userId: { clinicId, userId: user.id } },
    });

    if (existingStaff) {
      if (existingStaff.isActive) {
        return sendError(res, 'User is already a staff member of this clinic', 409);
      }
      // Reactivate
      await prisma.clinicStaff.update({
        where: { id: existingStaff.id },
        data: { isActive: true, role },
      });
    } else {
      await prisma.clinicStaff.create({
        data: { clinicId, userId: user.id, role },
      });
    }

    // If doctor, create DoctorClinic link
    if (role === 'DOCTOR') {
      const doctorProfile = await prisma.doctorProfile.findUnique({ where: { userId: user.id } });
      if (doctorProfile) {
        await prisma.doctorClinic.upsert({
          where: { doctorId_clinicId: { doctorId: doctorProfile.id, clinicId } },
          update: { isActive: true },
          create: { doctorId: doctorProfile.id, clinicId },
        });
      }
    }

    await createAuditLog({
      userId: req.user.id,
      action: 'STAFF_ADDED',
      entityType: 'ClinicStaff',
      entityId: clinicId,
      metadata: { staffUserId: user.id, role },
      ipAddress: req.ip,
    });

    return sendSuccess(res, { user: { id: user.id, name: user.name, mobile: user.mobile, role } }, 'Staff added successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/clinics/:id/staff - Get clinic staff
 */
const getStaff = async (req, res, next) => {
  try {
    const { id: clinicId } = req.params;

    const staff = await prisma.clinicStaff.findMany({
      where: { clinicId, isActive: true },
      include: {
        user: {
          select: { id: true, name: true, mobile: true, email: true, role: true },
          include: { doctorProfile: true },
        },
      },
    });

    return sendSuccess(res, { staff });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/clinics/:id/staff/:staffId/status - Update staff status
 */
const updateStaffStatus = async (req, res, next) => {
  try {
    const { id: clinicId, staffId } = req.params;
    const { isActive } = req.body;

    const staffRecord = await prisma.clinicStaff.findFirst({
      where: { id: staffId, clinicId },
    });

    if (!staffRecord) {
      return sendError(res, 'Staff record not found', 404);
    }

    await prisma.clinicStaff.update({
      where: { id: staffId },
      data: { isActive },
    });

    return sendSuccess(res, {}, `Staff ${isActive ? 'activated' : 'deactivated'} successfully`);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/clinics/:id/appointments - Get clinic appointments (owner/admin)
 */
const getClinicAppointments = async (req, res, next) => {
  try {
    const { id: clinicId } = req.params;
    const { date, status, doctorId, page = 1, limit = 30 } = req.query;
    const skip = (page - 1) * limit;

    // Verify access: owner or super admin
    if (req.user.role !== 'SUPER_ADMIN') {
      const clinic = await prisma.clinic.findFirst({ where: { id: clinicId, ownerId: req.user.id } });
      if (!clinic) {
        // Also allow receptionist/doctor of this clinic
        const staff = await prisma.clinicStaff.findFirst({
          where: { clinicId, userId: req.user.id, isActive: true },
        });
        if (!staff) return sendError(res, 'Access denied', 403);
      }
    }

    const where = { clinicId };
    if (status) where.status = status;
    if (doctorId) where.doctorId = doctorId;
    if (date) {
      const d = new Date(date);
      where.appointmentDate = {
        gte: new Date(d.setHours(0, 0, 0, 0)),
        lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        include: {
          patient: { select: { id: true, name: true, mobile: true } },
          doctor: { include: { user: { select: { id: true, name: true } } } },
          queueItem: { select: { id: true, status: true, position: true } },
        },
        orderBy: [{ appointmentDate: 'desc' }, { queueNumber: 'asc' }],
      }),
      prisma.appointment.count({ where }),
    ]);

    return sendPaginated(res, appointments, total, page, limit);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createClinic,
  getMyClinics,
  getClinic,
  updateClinic,
  addStaff,
  getStaff,
  updateStaffStatus,
  getClinicAppointments,
};
