import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { labOrders } from '@/db/schema';
import { eq, and, like, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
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
        .from(labOrders)
        .where(eq(labOrders.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Lab order not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const patientId = searchParams.get('patientId');
    const doctorId = searchParams.get('doctorId');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(labOrders);

    // Build filter conditions
    const conditions = [];

    if (search) {
      conditions.push(
        or(
          like(labOrders.testName, `%${search}%`),
          like(labOrders.testType, `%${search}%`),
          like(labOrders.notes, `%${search}%`)
        )
      );
    }

    if (patientId && !isNaN(parseInt(patientId))) {
      conditions.push(eq(labOrders.patientId, parseInt(patientId)));
    }

    if (doctorId && !isNaN(parseInt(doctorId))) {
      conditions.push(eq(labOrders.doctorId, parseInt(doctorId)));
    }

    if (status) {
      conditions.push(eq(labOrders.status, status));
    }

    if (priority) {
      conditions.push(eq(labOrders.priority, priority));
    }

    // Apply filters
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = sort === 'createdAt' ? labOrders.createdAt : labOrders.id;
    query = order === 'asc' ? query.orderBy(sortColumn) : query.orderBy(desc(sortColumn));

    // Apply pagination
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
      patientId,
      doctorId,
      testType,
      testName,
      priority,
      status,
      notes,
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!testName || testName.trim() === '') {
      return NextResponse.json(
        { error: 'Test name is required', code: 'MISSING_TEST_NAME' },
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

    // Validate optional fields if provided
    if (medicalRecordId && isNaN(parseInt(medicalRecordId))) {
      return NextResponse.json(
        { error: 'Medical record ID must be a valid integer', code: 'INVALID_MEDICAL_RECORD_ID' },
        { status: 400 }
      );
    }

    if (doctorId && isNaN(parseInt(doctorId))) {
      return NextResponse.json(
        { error: 'Doctor ID must be a valid integer', code: 'INVALID_DOCTOR_ID' },
        { status: 400 }
      );
    }

    // Prepare insert data with defaults and auto-generated fields
    const insertData: any = {
      patientId: parseInt(patientId),
      testName: testName.trim(),
      priority: priority?.trim() || 'routine',
      status: status?.trim() || 'ordered',
      createdAt: new Date().toISOString(),
    };

    // Add optional fields if provided
    if (medicalRecordId) {
      insertData.medicalRecordId = parseInt(medicalRecordId);
    }

    if (doctorId) {
      insertData.doctorId = parseInt(doctorId);
    }

    if (testType) {
      insertData.testType = testType.trim();
    }

    if (notes) {
      insertData.notes = notes.trim();
    }

    // Insert into database
    const newLabOrder = await db.insert(labOrders).values(insertData).returning();

    return NextResponse.json(newLabOrder[0], { status: 201 });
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if record exists
    const existing = await db
      .select()
      .from(labOrders)
      .where(eq(labOrders.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Lab order not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      medicalRecordId,
      patientId,
      doctorId,
      testType,
      testName,
      priority,
      status,
      notes,
    } = body;

    // Validate patientId if provided
    if (patientId !== undefined && isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    // Validate testName if provided
    if (testName !== undefined && testName.trim() === '') {
      return NextResponse.json(
        { error: 'Test name cannot be empty', code: 'INVALID_TEST_NAME' },
        { status: 400 }
      );
    }

    // Validate optional numeric fields if provided
    if (medicalRecordId !== undefined && medicalRecordId !== null && isNaN(parseInt(medicalRecordId))) {
      return NextResponse.json(
        { error: 'Medical record ID must be a valid integer', code: 'INVALID_MEDICAL_RECORD_ID' },
        { status: 400 }
      );
    }

    if (doctorId !== undefined && doctorId !== null && isNaN(parseInt(doctorId))) {
      return NextResponse.json(
        { error: 'Doctor ID must be a valid integer', code: 'INVALID_DOCTOR_ID' },
        { status: 400 }
      );
    }

    // Prepare update data
    const updateData: any = {};

    if (medicalRecordId !== undefined) {
      updateData.medicalRecordId = medicalRecordId ? parseInt(medicalRecordId) : null;
    }

    if (patientId !== undefined) {
      updateData.patientId = parseInt(patientId);
    }

    if (doctorId !== undefined) {
      updateData.doctorId = doctorId ? parseInt(doctorId) : null;
    }

    if (testType !== undefined) {
      updateData.testType = testType ? testType.trim() : null;
    }

    if (testName !== undefined) {
      updateData.testName = testName.trim();
    }

    if (priority !== undefined) {
      updateData.priority = priority.trim();
    }

    if (status !== undefined) {
      updateData.status = status.trim();
    }

    if (notes !== undefined) {
      updateData.notes = notes ? notes.trim() : null;
    }

    // Update record
    const updated = await db
      .update(labOrders)
      .set(updateData)
      .where(eq(labOrders.id, parseInt(id)))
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if record exists
    const existing = await db
      .select()
      .from(labOrders)
      .where(eq(labOrders.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Lab order not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete record
    const deleted = await db
      .delete(labOrders)
      .where(eq(labOrders.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Lab order deleted successfully',
        deletedRecord: deleted[0],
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