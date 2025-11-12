import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { prescriptions, patients } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record retrieval
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const record = await db
        .select()
        .from(prescriptions)
        .where(eq(prescriptions.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Prescription not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const doctorId = searchParams.get('doctorId');
    const status = searchParams.get('status');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(prescriptions);

    // Build filter conditions
    const conditions = [];
    if (patientId && !isNaN(parseInt(patientId))) {
      conditions.push(eq(prescriptions.patientId, parseInt(patientId)));
    }
    if (doctorId && !isNaN(parseInt(doctorId))) {
      conditions.push(eq(prescriptions.doctorId, parseInt(doctorId)));
    }
    if (status) {
      conditions.push(eq(prescriptions.status, status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = prescriptions[sort as keyof typeof prescriptions] || prescriptions.createdAt;
    query = order === 'asc' ? query.orderBy(sortColumn) : query.orderBy(sortColumn);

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
      medicalRecordId,
      doctorId,
      patientId,
      prescriptionDate,
      medications,
      instructions,
      validUntil,
      status,
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!prescriptionDate) {
      return NextResponse.json(
        { error: 'Prescription date is required', code: 'MISSING_PRESCRIPTION_DATE' },
        { status: 400 }
      );
    }

    // Validate patientId is a valid integer
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    // Verify patient exists
    const patientExists = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patientExists.length === 0) {
      return NextResponse.json(
        { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate medications if provided
    if (medications) {
      try {
        if (typeof medications !== 'object' || !Array.isArray(medications)) {
          return NextResponse.json(
            { error: 'Medications must be an array', code: 'INVALID_MEDICATIONS_FORMAT' },
            { status: 400 }
          );
        }
      } catch (e) {
        return NextResponse.json(
          { error: 'Invalid medications format', code: 'INVALID_MEDICATIONS_FORMAT' },
          { status: 400 }
        );
      }
    }

    const now = new Date().toISOString();

    // Prepare insert data with defaults
    const insertData: any = {
      patientId: parseInt(patientId),
      prescriptionDate: prescriptionDate.trim(),
      status: status?.trim() || 'active',
      createdAt: now,
    };

    // Add optional fields if provided
    if (medicalRecordId !== undefined && medicalRecordId !== null) {
      if (!isNaN(parseInt(medicalRecordId))) {
        insertData.medicalRecordId = parseInt(medicalRecordId);
      }
    }

    if (doctorId !== undefined && doctorId !== null) {
      if (!isNaN(parseInt(doctorId))) {
        insertData.doctorId = parseInt(doctorId);
      }
    }

    if (medications !== undefined && medications !== null) {
      insertData.medications = JSON.stringify(medications);
    }

    if (instructions !== undefined && instructions !== null) {
      insertData.instructions = instructions.trim();
    }

    if (validUntil !== undefined && validUntil !== null) {
      insertData.validUntil = validUntil.trim();
    }

    const newPrescription = await db
      .insert(prescriptions)
      .values(insertData)
      .returning();

    return NextResponse.json(newPrescription[0], { status: 201 });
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
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if record exists
    const existing = await db
      .select()
      .from(prescriptions)
      .where(eq(prescriptions.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Prescription not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      medicalRecordId,
      doctorId,
      patientId,
      prescriptionDate,
      medications,
      instructions,
      validUntil,
      status,
    } = body;

    // Validate patientId if provided
    if (patientId !== undefined) {
      if (!patientId || isNaN(parseInt(patientId))) {
        return NextResponse.json(
          { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }

      // Verify patient exists
      const patientExists = await db
        .select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patientExists.length === 0) {
        return NextResponse.json(
          { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
          { status: 404 }
        );
      }
    }

    // Validate medications if provided
    if (medications !== undefined) {
      try {
        if (medications !== null && (typeof medications !== 'object' || !Array.isArray(medications))) {
          return NextResponse.json(
            { error: 'Medications must be an array', code: 'INVALID_MEDICATIONS_FORMAT' },
            { status: 400 }
          );
        }
      } catch (e) {
        return NextResponse.json(
          { error: 'Invalid medications format', code: 'INVALID_MEDICATIONS_FORMAT' },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: any = {};

    if (medicalRecordId !== undefined) {
      updateData.medicalRecordId = medicalRecordId === null ? null : parseInt(medicalRecordId);
    }

    if (doctorId !== undefined) {
      updateData.doctorId = doctorId === null ? null : parseInt(doctorId);
    }

    if (patientId !== undefined) {
      updateData.patientId = parseInt(patientId);
    }

    if (prescriptionDate !== undefined) {
      updateData.prescriptionDate = prescriptionDate.trim();
    }

    if (medications !== undefined) {
      updateData.medications = medications === null ? null : JSON.stringify(medications);
    }

    if (instructions !== undefined) {
      updateData.instructions = instructions === null ? null : instructions.trim();
    }

    if (validUntil !== undefined) {
      updateData.validUntil = validUntil === null ? null : validUntil.trim();
    }

    if (status !== undefined) {
      updateData.status = status.trim();
    }

    const updated = await db
      .update(prescriptions)
      .set(updateData)
      .where(eq(prescriptions.id, parseInt(id)))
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
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if record exists
    const existing = await db
      .select()
      .from(prescriptions)
      .where(eq(prescriptions.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Prescription not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(prescriptions)
      .where(eq(prescriptions.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Prescription deleted successfully',
        data: deleted[0],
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