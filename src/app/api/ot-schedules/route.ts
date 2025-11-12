import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { otSchedules, patients } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record retrieval
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const schedule = await db.select()
        .from(otSchedules)
        .where(eq(otSchedules.id, parseInt(id)))
        .limit(1);

      if (schedule.length === 0) {
        return NextResponse.json({ 
          error: 'OT schedule not found',
          code: "NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(schedule[0], { status: 200 });
    }

    // List with filters and pagination
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const surgeonId = searchParams.get('surgeonId');
    const status = searchParams.get('status');
    const scheduledDate = searchParams.get('scheduledDate');

    let query = db.select().from(otSchedules);

    // Build filter conditions
    const conditions = [];
    
    if (patientId && !isNaN(parseInt(patientId))) {
      conditions.push(eq(otSchedules.patientId, parseInt(patientId)));
    }
    
    if (surgeonId && !isNaN(parseInt(surgeonId))) {
      conditions.push(eq(otSchedules.surgeonId, parseInt(surgeonId)));
    }
    
    if (status) {
      conditions.push(eq(otSchedules.status, status));
    }
    
    if (scheduledDate) {
      conditions.push(eq(otSchedules.scheduledDate, scheduledDate));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const schedules = await query.limit(limit).offset(offset);

    return NextResponse.json(schedules, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      patientId, 
      surgeonId, 
      surgeryType, 
      otRoom, 
      scheduledDate, 
      scheduledTime,
      durationMinutes,
      status,
      anesthesiaType,
      notes
    } = body;

    // Validation: Required fields
    if (!patientId) {
      return NextResponse.json({ 
        error: "Patient ID is required",
        code: "MISSING_PATIENT_ID" 
      }, { status: 400 });
    }

    if (!scheduledDate) {
      return NextResponse.json({ 
        error: "Scheduled date is required",
        code: "MISSING_SCHEDULED_DATE" 
      }, { status: 400 });
    }

    if (!scheduledTime) {
      return NextResponse.json({ 
        error: "Scheduled time is required",
        code: "MISSING_SCHEDULED_TIME" 
      }, { status: 400 });
    }

    // Validate patientId is a valid integer
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json({ 
        error: "Invalid patient ID",
        code: "INVALID_PATIENT_ID" 
      }, { status: 400 });
    }

    // Validate patient exists
    const patient = await db.select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patient.length === 0) {
      return NextResponse.json({ 
        error: "Patient not found",
        code: "PATIENT_NOT_FOUND" 
      }, { status: 404 });
    }

    // Prepare insert data
    const newSchedule = await db.insert(otSchedules)
      .values({
        patientId: parseInt(patientId),
        surgeonId: surgeonId ? parseInt(surgeonId) : null,
        surgeryType: surgeryType?.trim() || null,
        otRoom: otRoom?.trim() || null,
        scheduledDate: scheduledDate.trim(),
        scheduledTime: scheduledTime.trim(),
        durationMinutes: durationMinutes ? parseInt(durationMinutes) : null,
        status: status?.trim() || 'scheduled',
        anesthesiaType: anesthesiaType?.trim() || null,
        notes: notes?.trim() || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newSchedule[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(otSchedules)
      .where(eq(otSchedules.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'OT schedule not found',
        code: "NOT_FOUND" 
      }, { status: 404 });
    }

    const body = await request.json();
    const { 
      patientId,
      surgeonId, 
      surgeryType, 
      otRoom, 
      scheduledDate, 
      scheduledTime,
      durationMinutes,
      status,
      anesthesiaType,
      notes
    } = body;

    // Validate patientId if provided
    if (patientId) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json({ 
          error: "Invalid patient ID",
          code: "INVALID_PATIENT_ID" 
        }, { status: 400 });
      }

      // Validate patient exists
      const patient = await db.select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patient.length === 0) {
        return NextResponse.json({ 
          error: "Patient not found",
          code: "PATIENT_NOT_FOUND" 
        }, { status: 404 });
      }
    }

    // Prepare update data - only include fields that are provided
    const updateData: Record<string, any> = {};

    if (patientId !== undefined) updateData.patientId = parseInt(patientId);
    if (surgeonId !== undefined) updateData.surgeonId = surgeonId ? parseInt(surgeonId) : null;
    if (surgeryType !== undefined) updateData.surgeryType = surgeryType?.trim() || null;
    if (otRoom !== undefined) updateData.otRoom = otRoom?.trim() || null;
    if (scheduledDate !== undefined) updateData.scheduledDate = scheduledDate.trim();
    if (scheduledTime !== undefined) updateData.scheduledTime = scheduledTime.trim();
    if (durationMinutes !== undefined) updateData.durationMinutes = durationMinutes ? parseInt(durationMinutes) : null;
    if (status !== undefined) updateData.status = status.trim();
    if (anesthesiaType !== undefined) updateData.anesthesiaType = anesthesiaType?.trim() || null;
    if (notes !== undefined) updateData.notes = notes?.trim() || null;

    const updated = await db.update(otSchedules)
      .set(updateData)
      .where(eq(otSchedules.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ 
        error: 'Failed to update OT schedule',
        code: "UPDATE_FAILED" 
      }, { status: 500 });
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(otSchedules)
      .where(eq(otSchedules.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'OT schedule not found',
        code: "NOT_FOUND" 
      }, { status: 404 });
    }

    const deleted = await db.delete(otSchedules)
      .where(eq(otSchedules.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ 
        error: 'Failed to delete OT schedule',
        code: "DELETE_FAILED" 
      }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'OT schedule deleted successfully',
      deletedRecord: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}