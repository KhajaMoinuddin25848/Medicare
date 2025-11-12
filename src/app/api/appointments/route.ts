import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { appointments } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single appointment by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const appointment = await db
        .select()
        .from(appointments)
        .where(eq(appointments.id, parseInt(id)))
        .limit(1);

      if (appointment.length === 0) {
        return NextResponse.json(
          { error: 'Appointment not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(appointment[0], { status: 200 });
    }

    // List appointments with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const status = searchParams.get('status');
    const patientId = searchParams.get('patient_id');
    const doctorId = searchParams.get('doctor_id');
    const departmentId = searchParams.get('department_id');

    let query = db.select().from(appointments);

    // Build filter conditions
    const conditions = [];
    if (status) {
      conditions.push(eq(appointments.status, status));
    }
    if (patientId) {
      const patientIdInt = parseInt(patientId);
      if (!isNaN(patientIdInt)) {
        conditions.push(eq(appointments.patientId, patientIdInt));
      }
    }
    if (doctorId) {
      const doctorIdInt = parseInt(doctorId);
      if (!isNaN(doctorIdInt)) {
        conditions.push(eq(appointments.doctorId, doctorIdInt));
      }
    }
    if (departmentId) {
      const departmentIdInt = parseInt(departmentId);
      if (!isNaN(departmentIdInt)) {
        conditions.push(eq(appointments.departmentId, departmentIdInt));
      }
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      patientId,
      doctorId,
      departmentId,
      appointmentDate,
      appointmentTime,
      status,
      reason,
      notes,
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!doctorId) {
      return NextResponse.json(
        { error: 'Doctor ID is required', code: 'MISSING_DOCTOR_ID' },
        { status: 400 }
      );
    }

    if (!departmentId) {
      return NextResponse.json(
        { error: 'Department ID is required', code: 'MISSING_DEPARTMENT_ID' },
        { status: 400 }
      );
    }

    if (!appointmentDate || appointmentDate.trim() === '') {
      return NextResponse.json(
        { error: 'Appointment date is required', code: 'MISSING_APPOINTMENT_DATE' },
        { status: 400 }
      );
    }

    if (!appointmentTime || appointmentTime.trim() === '') {
      return NextResponse.json(
        { error: 'Appointment time is required', code: 'MISSING_APPOINTMENT_TIME' },
        { status: 400 }
      );
    }

    if (!reason || reason.trim() === '') {
      return NextResponse.json(
        { error: 'Reason is required', code: 'MISSING_REASON' },
        { status: 400 }
      );
    }

    // Validate IDs are integers
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(doctorId))) {
      return NextResponse.json(
        { error: 'Doctor ID must be a valid integer', code: 'INVALID_DOCTOR_ID' },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(departmentId))) {
      return NextResponse.json(
        { error: 'Department ID must be a valid integer', code: 'INVALID_DEPARTMENT_ID' },
        { status: 400 }
      );
    }

    // Create appointment with defaults
    const newAppointment = await db
      .insert(appointments)
      .values({
        patientId: parseInt(patientId),
        doctorId: parseInt(doctorId),
        departmentId: parseInt(departmentId),
        appointmentDate: appointmentDate.trim(),
        appointmentTime: appointmentTime.trim(),
        status: status?.trim() || 'scheduled',
        reason: reason.trim(),
        notes: notes?.trim() || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newAppointment[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if appointment exists
    const existing = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Appointment not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      patientId,
      doctorId,
      departmentId,
      appointmentDate,
      appointmentTime,
      status,
      reason,
      notes,
    } = body;

    // Build update object with only provided fields
    const updates: any = {};

    if (patientId !== undefined) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json(
          { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }
      updates.patientId = parseInt(patientId);
    }

    if (doctorId !== undefined) {
      if (isNaN(parseInt(doctorId))) {
        return NextResponse.json(
          { error: 'Doctor ID must be a valid integer', code: 'INVALID_DOCTOR_ID' },
          { status: 400 }
        );
      }
      updates.doctorId = parseInt(doctorId);
    }

    if (departmentId !== undefined) {
      if (isNaN(parseInt(departmentId))) {
        return NextResponse.json(
          { error: 'Department ID must be a valid integer', code: 'INVALID_DEPARTMENT_ID' },
          { status: 400 }
        );
      }
      updates.departmentId = parseInt(departmentId);
    }

    if (appointmentDate !== undefined) {
      if (!appointmentDate || appointmentDate.trim() === '') {
        return NextResponse.json(
          { error: 'Appointment date cannot be empty', code: 'EMPTY_APPOINTMENT_DATE' },
          { status: 400 }
        );
      }
      updates.appointmentDate = appointmentDate.trim();
    }

    if (appointmentTime !== undefined) {
      if (!appointmentTime || appointmentTime.trim() === '') {
        return NextResponse.json(
          { error: 'Appointment time cannot be empty', code: 'EMPTY_APPOINTMENT_TIME' },
          { status: 400 }
        );
      }
      updates.appointmentTime = appointmentTime.trim();
    }

    if (status !== undefined) {
      updates.status = status.trim();
    }

    if (reason !== undefined) {
      if (!reason || reason.trim() === '') {
        return NextResponse.json(
          { error: 'Reason cannot be empty', code: 'EMPTY_REASON' },
          { status: 400 }
        );
      }
      updates.reason = reason.trim();
    }

    if (notes !== undefined) {
      updates.notes = notes ? notes.trim() : null;
    }

    // Update appointment
    const updated = await db
      .update(appointments)
      .set(updates)
      .where(eq(appointments.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if appointment exists
    const existing = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Appointment not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete appointment
    const deleted = await db
      .delete(appointments)
      .where(eq(appointments.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Appointment deleted successfully',
        appointment: deleted[0],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}