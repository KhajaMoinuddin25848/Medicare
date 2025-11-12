import { db } from '@/db';
import { departments } from '@/db/schema';

async function main() {
    const sampleDepartments = [
        {
            name: 'Cardiology',
            description: 'Specializes in heart and cardiovascular diseases',
            headDoctorId: null,
            createdAt: new Date('2022-03-15').toISOString(),
        },
        {
            name: 'Pediatrics',
            description: 'Provides medical care for infants, children, and adolescents',
            headDoctorId: null,
            createdAt: new Date('2022-05-20').toISOString(),
        },
        {
            name: 'Orthopedics',
            description: 'Focuses on musculoskeletal system, bones, joints, and muscles',
            headDoctorId: null,
            createdAt: new Date('2022-07-10').toISOString(),
        },
        {
            name: 'Emergency',
            description: 'Provides immediate medical care for acute illnesses and injuries',
            headDoctorId: null,
            createdAt: new Date('2022-01-05').toISOString(),
        },
        {
            name: 'Neurology',
            description: 'Specializes in disorders of the nervous system and brain',
            headDoctorId: null,
            createdAt: new Date('2023-02-18').toISOString(),
        },
        {
            name: 'General Medicine',
            description: 'Provides comprehensive medical care for adult patients',
            headDoctorId: null,
            createdAt: new Date('2022-04-25').toISOString(),
        },
        {
            name: 'Surgery',
            description: 'Performs surgical procedures and operations',
            headDoctorId: null,
            createdAt: new Date('2023-06-12').toISOString(),
        },
        {
            name: 'Dermatology',
            description: 'Specializes in skin, hair, and nail conditions',
            headDoctorId: null,
            createdAt: new Date('2023-09-08').toISOString(),
        },
    ];

    await db.insert(departments).values(sampleDepartments);
    
    console.log('✅ Departments seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});