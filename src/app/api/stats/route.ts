import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { patients, doctors, departments, appointments } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Calculate total patients count
    const totalPatientsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(patients);
    const totalPatients = Number(totalPatientsResult[0]?.count || 0);

    // Calculate total doctors count
    const totalDoctorsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(doctors);
    const totalDoctors = Number(totalDoctorsResult[0]?.count || 0);

    // Calculate total departments count
    const totalDepartmentsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(departments);
    const totalDepartments = Number(totalDepartmentsResult[0]?.count || 0);

    // Calculate today's appointments count
    const todaysAppointmentsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(appointments)
      .where(eq(appointments.appointmentDate, today));
    const todaysAppointments = Number(todaysAppointmentsResult[0]?.count || 0);

    // Calculate pending appointments count (status = "scheduled")
    const pendingAppointmentsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(appointments)
      .where(eq(appointments.status, 'scheduled'));
    const pendingAppointments = Number(pendingAppointmentsResult[0]?.count || 0);

    // Calculate completed appointments count (status = "completed")
    const completedAppointmentsResult = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(appointments)
      .where(eq(appointments.status, 'completed'));
    const completedAppointments = Number(completedAppointmentsResult[0]?.count || 0);

    // Return statistics object
    return NextResponse.json({
      totalPatients,
      totalDoctors,
      totalDepartments,
      todaysAppointments,
      pendingAppointments,
      completedAppointments
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}