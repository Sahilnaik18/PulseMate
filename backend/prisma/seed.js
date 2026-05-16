require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting PulseMate seed...');

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.queueItem.deleteMany();
  await prisma.queue.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctorClinic.deleteMany();
  await prisma.clinicStaff.deleteMany();
  await prisma.clinic.deleteMany();
  await prisma.doctorProfile.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.otp.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Password@123', 12);

  // ─── Super Admin ──────────────────────────────────────────────────────────
  const superAdmin = await prisma.user.create({
    data: {
      name: 'Super Admin',
      mobile: '+919000000001',
      email: 'admin@pulsemate.com',
      role: 'SUPER_ADMIN',
      passwordHash,
    },
  });
  console.log('✅ Super Admin created:', superAdmin.mobile);

  // ─── Clinic Owner ─────────────────────────────────────────────────────────
  const clinicOwner = await prisma.user.create({
    data: {
      name: 'Dr. Rajesh Sharma',
      mobile: '+919000000002',
      email: 'owner@pulsemate.com',
      role: 'CLINIC_OWNER',
      passwordHash,
    },
  });
  console.log('✅ Clinic Owner created:', clinicOwner.mobile);

  // ─── Doctors ──────────────────────────────────────────────────────────────
  const doctor1 = await prisma.user.create({
    data: {
      name: 'Dr. Priya Mehta',
      mobile: '+919000000003',
      email: 'doctor1@pulsemate.com',
      role: 'DOCTOR',
      passwordHash,
      doctorProfile: {
        create: {
          specialization: 'Cardiologist',
          experienceYears: 12,
          education: 'MBBS, MD - Cardiology, AIIMS Delhi',
          consultationFee: 800,
          onlineAvailable: true,
          offlineAvailable: true,
          bio: 'Experienced cardiologist with 12 years of practice. Specializes in interventional cardiology.',
          avgConsultationMins: 15,
        },
      },
    },
    include: { doctorProfile: true },
  });

  const doctor2 = await prisma.user.create({
    data: {
      name: 'Dr. Amit Patel',
      mobile: '+919000000004',
      email: 'doctor2@pulsemate.com',
      role: 'DOCTOR',
      passwordHash,
      doctorProfile: {
        create: {
          specialization: 'General Physician',
          experienceYears: 8,
          education: 'MBBS, DNB - General Medicine',
          consultationFee: 500,
          onlineAvailable: false,
          offlineAvailable: true,
          bio: 'General physician with expertise in preventive medicine and chronic disease management.',
          avgConsultationMins: 10,
        },
      },
    },
    include: { doctorProfile: true },
  });
  console.log('✅ Doctors created:', doctor1.mobile, doctor2.mobile);

  // ─── Receptionist ─────────────────────────────────────────────────────────
  const receptionist = await prisma.user.create({
    data: {
      name: 'Sunita Verma',
      mobile: '+919000000005',
      email: 'reception@pulsemate.com',
      role: 'RECEPTIONIST',
      passwordHash,
    },
  });
  console.log('✅ Receptionist created:', receptionist.mobile);

  // ─── Patients ─────────────────────────────────────────────────────────────
  const patient1 = await prisma.user.create({
    data: {
      name: 'Rahul Kumar',
      mobile: '+919000000006',
      role: 'PATIENT',
      patientProfile: {
        create: {
          age: 35,
          gender: 'MALE',
          address: '123 MG Road, Bangalore',
          emergencyContact: '+919000000099',
          bloodGroup: 'O+',
        },
      },
    },
  });

  const patient2 = await prisma.user.create({
    data: {
      name: 'Anita Singh',
      mobile: '+919000000007',
      role: 'PATIENT',
      patientProfile: {
        create: {
          age: 28,
          gender: 'FEMALE',
          address: '456 Koramangala, Bangalore',
          bloodGroup: 'A+',
        },
      },
    },
  });

  const patient3 = await prisma.user.create({
    data: {
      name: 'Vikram Nair',
      mobile: '+919000000008',
      role: 'PATIENT',
      patientProfile: {
        create: {
          age: 45,
          gender: 'MALE',
          address: '789 Indiranagar, Bangalore',
          bloodGroup: 'B+',
        },
      },
    },
  });
  console.log('✅ Patients created');

  // ─── Clinic ───────────────────────────────────────────────────────────────
  const clinic = await prisma.clinic.create({
    data: {
      name: 'PulseMate Health Clinic',
      ownerId: clinicOwner.id,
      phone: '+918000000001',
      address: '100 Health Street, Koramangala',
      city: 'Bangalore',
      latitude: 12.9352,
      longitude: 77.6245,
      isVerified: true,
      openingTime: '09:00',
      closingTime: '20:00',
      description: 'A modern multi-specialty clinic offering comprehensive healthcare services.',
    },
  });
  console.log('✅ Clinic created:', clinic.name);

  // ─── Clinic Staff ─────────────────────────────────────────────────────────
  await prisma.clinicStaff.createMany({
    data: [
      { clinicId: clinic.id, userId: clinicOwner.id, role: 'OWNER' },
      { clinicId: clinic.id, userId: doctor1.id, role: 'DOCTOR' },
      { clinicId: clinic.id, userId: doctor2.id, role: 'DOCTOR' },
      { clinicId: clinic.id, userId: receptionist.id, role: 'RECEPTIONIST' },
    ],
  });

  // ─── Doctor-Clinic Links ──────────────────────────────────────────────────
  const doctorClinic1 = await prisma.doctorClinic.create({
    data: {
      doctorId: doctor1.doctorProfile.id,
      clinicId: clinic.id,
      consultationFee: 800,
      availableDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      startTime: '09:00',
      endTime: '17:00',
      avgConsultationMins: 15,
    },
  });

  const doctorClinic2 = await prisma.doctorClinic.create({
    data: {
      doctorId: doctor2.doctorProfile.id,
      clinicId: clinic.id,
      consultationFee: 500,
      availableDays: ['MON', 'WED', 'FRI', 'SAT'],
      startTime: '10:00',
      endTime: '18:00',
      avgConsultationMins: 10,
    },
  });
  console.log('✅ Doctor-Clinic links created');

  // ─── Sample Appointments ──────────────────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const appt1 = await prisma.appointment.create({
    data: {
      patientId: patient1.id,
      doctorId: doctor1.doctorProfile.id,
      clinicId: clinic.id,
      appointmentType: 'OFFLINE',
      appointmentDate: today,
      slotTime: '10:00',
      status: 'BOOKED',
      queueNumber: 1,
      estimatedWaitMinutes: 15,
      symptoms: 'Chest pain and shortness of breath',
    },
  });

  const appt2 = await prisma.appointment.create({
    data: {
      patientId: patient2.id,
      doctorId: doctor1.doctorProfile.id,
      clinicId: clinic.id,
      appointmentType: 'OFFLINE',
      appointmentDate: today,
      slotTime: '10:15',
      status: 'BOOKED',
      queueNumber: 2,
      estimatedWaitMinutes: 30,
      symptoms: 'Regular checkup',
    },
  });

  const appt3 = await prisma.appointment.create({
    data: {
      patientId: patient3.id,
      doctorId: doctor2.doctorProfile.id,
      clinicId: clinic.id,
      appointmentType: 'OFFLINE',
      appointmentDate: today,
      slotTime: '11:00',
      status: 'BOOKED',
      queueNumber: 1,
      estimatedWaitMinutes: 10,
      symptoms: 'Fever and cold',
    },
  });
  console.log('✅ Sample appointments created');

  // ─── Sample Queue ─────────────────────────────────────────────────────────
  const queue1 = await prisma.queue.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor1.doctorProfile.id,
      date: today,
      status: 'ACTIVE',
    },
  });

  await prisma.queueItem.createMany({
    data: [
      {
        queueId: queue1.id,
        appointmentId: appt1.id,
        patientId: patient1.id,
        queueNumber: 1,
        status: 'WAITING',
        position: 1,
      },
      {
        queueId: queue1.id,
        appointmentId: appt2.id,
        patientId: patient2.id,
        queueNumber: 2,
        status: 'WAITING',
        position: 2,
      },
    ],
  });

  const queue2 = await prisma.queue.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor2.doctorProfile.id,
      date: today,
      status: 'ACTIVE',
    },
  });

  await prisma.queueItem.create({
    data: {
      queueId: queue2.id,
      appointmentId: appt3.id,
      patientId: patient3.id,
      queueNumber: 1,
      status: 'WAITING',
      position: 1,
    },
  });

  console.log('✅ Sample queues created');

  console.log('\n🎉 Seed completed successfully!\n');
  console.log('─────────────────────────────────────────');
  console.log('📋 Test Credentials (Password: Password@123)');
  console.log('─────────────────────────────────────────');
  console.log('Super Admin:    +919000000001 | admin@pulsemate.com');
  console.log('Clinic Owner:   +919000000002 | owner@pulsemate.com');
  console.log('Doctor 1:       +919000000003 | doctor1@pulsemate.com');
  console.log('Doctor 2:       +919000000004 | doctor2@pulsemate.com');
  console.log('Receptionist:   +919000000005 | reception@pulsemate.com');
  console.log('Patient 1:      +919000000006 (OTP login)');
  console.log('Patient 2:      +919000000007 (OTP login)');
  console.log('Patient 3:      +919000000008 (OTP login)');
  console.log('─────────────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
