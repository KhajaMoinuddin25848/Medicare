import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { radiologyOrders, patients } from '@/db/schema';
import { eq, and, like, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const record = await db
        .select()
        .from(radiologyOrders)
        .where(eq(radiologyOrders.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Radiology order not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const doctorId = searchParams.get('doctorId');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const modality = searchParams.get('modality');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(radiologyOrders);

    const conditions = [];

    if (patientId) {
      const patientIdInt = parseInt(patientId);
      if (!isNaN(patientIdInt)) {
        conditions.push(eq(radiologyOrders.patientId, patientIdInt));
      }
    }

    if (doctorId) {
      const doctorIdInt = parseInt(doctorId);
      if (!isNaN(doctorIdInt)) {
        conditions.push(eq(radiologyOrders.doctorId, doctorIdInt));
      }
    }

    if (status) {
      conditions.push(eq(radiologyOrders.status, status));
    }

    if (priority) {
      conditions.push(eq(radiologyOrders.priority, priority));
    }

    if (modality) {
      conditions.push(eq(radiologyOrders.modality, modality));
    }

    if (search) {
      conditions.push(
        or(
          like(radiologyOrders.studyType, `%${search}%`),
          like(radiologyOrders.modality, `%${search}%`),
          like(radiologyOrders.bodyPart, `%${search}%`),
          like(radiologyOrders.status, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    if (sort === 'createdAt') {
      query = order === 'asc' 
        ? query.orderBy(radiologyOrders.createdAt)
        : query.orderBy(desc(radiologyOrders.createdAt));
    } else if (sort === 'scheduledDate') {
      query = order === 'asc'
        ? query.orderBy(radiologyOrders.scheduledDate)
        : query.orderBy(desc(radiologyOrders.scheduledDate));
    } else if (sort === 'priority') {
      query = order === 'asc'
        ? query.orderBy(radiologyOrders.priority)
        : query.orderBy(desc(radiologyOrders.priority));
    } else if (sort === 'status') {
      query = order === 'asc'
        ? query.orderBy(radiologyOrders.status)
        : query.orderBy(desc(radiologyOrders.status));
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
      studyType,
      modality,
      bodyPart,
      priority,
      status,
      scheduledDate,
      scheduledTime,
    } = body;

    if (!patientId) {
      return NextResponse.json(
        { error: 'patientId is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'patientId must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    const patientExists = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patientExists.length === 0) {
      return NextResponse.json(
        { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
        { status: 400 }
      );
    }

    if (modality && !['X-Ray', 'CT', 'MRI', 'Ultrasound'].includes(modality)) {
      return NextResponse.json(
        { error: 'Invalid modality. Must be one of: X-Ray, CT, MRI, Ultrasound', code: 'INVALID_MODALITY' },
        { status: 400 }
      );
    }

    const insertData = {
      patientId: parseInt(patientId),
      doctorId: doctorId ? parseInt(doctorId) : null,
      studyType: studyType?.trim() || null,
      modality: modality?.trim() || null,
      bodyPart: bodyPart?.trim() || null,
      priority: priority?.trim() || 'routine',
      status: status?.trim() || 'scheduled',
      scheduledDate: scheduledDate || null,
      scheduledTime: scheduledTime || null,
      createdAt: new Date().toISOString(),
    };

    const newRecord = await db
      .insert(radiologyOrders)
      .values(insertData)
      .returning();

    return NextResponse.json(newRecord[0], { status: 201 });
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

    const recordExists = await db
      .select()
      .from(radiologyOrders)
      .where(eq(radiologyOrders.id, parseInt(id)))
      .limit(1);

    if (recordExists.length === 0) {
      return NextResponse.json(
        { error: 'Radiology order not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      patientId,
      doctorId,
      studyType,
      modality,
      bodyPart,
      priority,
      status,
      scheduledDate,
      scheduledTime,
    } = body;

    if (patientId !== undefined) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json(
          { error: 'patientId must be a valid integer', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }

      const patientExists = await db
        .select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patientExists.length === 0) {
        return NextResponse.json(
          { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
          { status: 400 }
        );
      }
    }

    if (modality && !['X-Ray', 'CT', 'MRI', 'Ultrasound'].includes(modality)) {
      return NextResponse.json(
        { error: 'Invalid modality. Must be one of: X-Ray, CT, MRI, Ultrasound', code: 'INVALID_MODALITY' },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (patientId !== undefined) updateData.patientId = parseInt(patientId);
    if (doctorId !== undefined) updateData.doctorId = doctorId ? parseInt(doctorId) : null;
    if (studyType !== undefined) updateData.studyType = studyType?.trim() || null;
    if (modality !== undefined) updateData.modality = modality?.trim() || null;
    if (bodyPart !== undefined) updateData.bodyPart = bodyPart?.trim() || null;
    if (priority !== undefined) updateData.priority = priority?.trim() || 'routine';
    if (status !== undefined) updateData.status = status?.trim() || 'scheduled';
    if (scheduledDate !== undefined) updateData.scheduledDate = scheduledDate || null;
    if (scheduledTime !== undefined) updateData.scheduledTime = scheduledTime || null;

    const updated = await db
      .update(radiologyOrders)
      .set(updateData)
      .where(eq(radiologyOrders.id, parseInt(id)))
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

    const recordExists = await db
      .select()
      .from(radiologyOrders)
      .where(eq(radiologyOrders.id, parseInt(id)))
      .limit(1);

    if (recordExists.length === 0) {
      return NextResponse.json(
        { error: 'Radiology order not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(radiologyOrders)
      .where(eq(radiologyOrders.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Radiology order deleted successfully',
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