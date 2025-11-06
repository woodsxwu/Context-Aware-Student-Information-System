import { PrismaClient, UserRole, SupportLevel, IncidentSeverity } from './generated/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@school.edu',
      username: 'admin',
      firstName: 'System',
      lastName: 'Administrator',
      role: UserRole.ADMIN,
      password: adminPassword,
    },
  });

  // Create sample teachers
  const teacherPassword = await bcrypt.hash('teacher123', 10);
  const teacher1 = await prisma.user.create({
    data: {
      email: 'sarah.johnson@school.edu',
      username: 'sjohnson',
      firstName: 'Sarah',
      lastName: 'Johnson',
      role: UserRole.TEACHER,
      password: teacherPassword,
    },
  });

  const teacher2 = await prisma.user.create({
    data: {
      email: 'mike.davis@school.edu',
      username: 'mdavis',
      firstName: 'Mike',
      lastName: 'Davis',
      role: UserRole.EDUCATIONAL_ASSISTANT,
      password: teacherPassword,
    },
  });

  // Create sample students
  const student1 = await prisma.student.create({
    data: {
      firstName: 'Alex',
      lastName: 'Thompson',
      dateOfBirth: new Date('2010-03-15'),
      grade: '8th',
      studentId: 'STU001',
      condition: 'ADHD',
      conditionDetails: 'Attention Deficit Hyperactivity Disorder - Combined Type',
      supportLevel: SupportLevel.MODERATE,
      emergencyContact: 'Jennifer Thompson (Mother)',
      emergencyPhone: '(555) 123-4567',
      medicalInfo: 'Takes Ritalin 10mg twice daily',
      accommodations: ['Extended time on tests', 'Preferential seating', 'Movement breaks'],
      iepGoals: 'Improve attention span and organizational skills',
    },
  });

  const student2 = await prisma.student.create({
    data: {
      firstName: 'Emma',
      lastName: 'Rodriguez',
      dateOfBirth: new Date('2011-07-22'),
      grade: '7th',
      studentId: 'STU002',
      condition: 'Autism Spectrum Disorder',
      conditionDetails: 'Level 2 ASD with communication challenges',
      supportLevel: SupportLevel.HIGH,
      emergencyContact: 'Carlos Rodriguez (Father)',
      emergencyPhone: '(555) 987-6543',
      medicalInfo: 'Sensory sensitivities to loud noises and bright lights',
      accommodations: ['Quiet space for breaks', 'Visual schedule', 'Reduced auditory stimuli'],
      iepGoals: 'Develop social communication skills and emotional regulation',
    },
  });

  // Create student assignments
  await prisma.studentAssignment.createMany({
    data: [
      {
        studentId: student1.id,
        userId: teacher1.id,
        role: 'Primary Teacher',
      },
      {
        studentId: student1.id,
        userId: teacher2.id,
        role: 'Educational Assistant',
      },
      {
        studentId: student2.id,
        userId: teacher1.id,
        role: 'Primary Teacher',
      },
    ],
  });

  // Create sample incident
  const incident = await prisma.incident.create({
    data: {
      studentId: student1.id,
      reportedBy: teacher1.id,
      date: new Date('2024-10-15'),
      time: '10:30 AM',
      location: 'Math Classroom',
      severity: IncidentSeverity.MODERATE,
      description: 'Student became agitated during math test, threw pencil and left seat without permission',
      triggers: ['Test anxiety', 'Time pressure', 'Frustration with math problems'],
      context: 'Mid-term math assessment, student appeared stressed from the beginning of class',
      response: 'Provided calming break in quiet corner, offered alternative assessment format',
      outcome: 'Student calmed down after 10 minutes, completed modified assessment successfully',
      followUp: 'Schedule meeting with parents to discuss test accommodations',
    },
  });

  // Create sample strategies
  await prisma.strategy.createMany({
    data: [
      {
        studentId: student1.id,
        incidentId: incident.id,
        createdBy: teacher1.id,
        title: 'Test Anxiety Management',
        description: 'Pre-test calming routine and modified assessment format',
        implementation: 'Allow 5-minute breathing exercise before tests, provide extended time, and offer alternative quiet space',
        effectiveness: 'EFFECTIVE',
        notes: 'Student responded well to breathing exercises and quiet space',
      },
      {
        studentId: student2.id,
        createdBy: teacher1.id,
        title: 'Sensory Break Protocol',
        description: 'Structured sensory breaks to prevent overstimulation',
        implementation: 'Schedule 10-minute breaks every 45 minutes in designated quiet space with noise-canceling headphones',
        effectiveness: 'HIGHLY_EFFECTIVE',
        notes: 'Significant reduction in meltdowns since implementing regular breaks',
      },
    ],
  });

  console.log('Database seeded successfully!');
  console.log('Created:');
  console.log(`- Admin user: ${admin.email}`);
  console.log(`- Teachers: ${teacher1.email}, ${teacher2.email}`);
  console.log(`- Students: ${student1.firstName} ${student1.lastName}, ${student2.firstName} ${student2.lastName}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });