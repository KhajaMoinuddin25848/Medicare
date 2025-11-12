import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { admissions, patients, beds } from '@/db/schema';
import { eq, and, or, like, desc } from 'drizzle-orm';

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

      const admission = await db
        .select()
        .from(admissions)
        .where(eq(admissions.id, parseInt(id)))
        .limit(1);

      if (admission.length === 0) {
        return NextResponse.json(
          { error: 'Admission not found', code: 'ADMISSION_NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(admission[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const bedId = searchParams.get('bedId');
    const status = searchParams.get('status');
    const admissionType = searchParams.get('admissionType');
    const search = searchParams.get('search');

    let query = db.select().from(admissions);

    // Build filter conditions
    const conditions = [];

    if (patientId && !isNaN(parseInt(patientId))) {
      conditions.push(eq(admissions.patientId, parseInt(patientId)));
    }

    if (bedId && !isNaN(parseInt(bedId))) {
      conditions.push(eq(admissions.bedId, parseInt(bedId)));
    }

    if (status) {
      conditions.push(eq(admissions.status, status));
    }

    if (admissionType) {
      conditions.push(eq(admissions.admissionType, admissionType));
    }

    if (search) {
      conditions.push(
        or(
          like(admissions.diagnosis, `%${search}%`),
          like(admissions.status, `%${search}%`),
          like(admissions.admissionType, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(admissions.admissionDate))
      .limit(limit)
      .offset(offset);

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
      bedId, 
      admissionDate, 
      admissionTime, 
      admissionType, 
      attendingDoctorId, 
      diagnosis, 
      status, 
      dischargeDate, 
      dischargeTime 
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!admissionDate) {
      return NextResponse.json(
        { error: 'Admission date is required', code: 'MISSING_ADMISSION_DATE' },
        { status: 400 }
      );
    }

    if (!admissionTime) {
      return NextResponse.json(
        { error: 'Admission time is required', code: 'MISSING_ADMISSION_TIME' },
        { status: 400 }
      );
    }

    // Validate patientId is a valid integer
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid number', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    // Validate patient exists
    const patient = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patient.length === 0) {
      return NextResponse.json(
        { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Validate bed exists if bedId provided
    if (bedId) {
      if (isNaN(parseInt(bedId))) {
        return NextResponse.json(
          { error: 'Bed ID must be a valid number', code: 'INVALID_BED_ID' },
          { status: 400 }
        );
      }

      const bed = await db
        .select()
        .from(beds)
        .where(eq(beds.id, parseInt(bedId)))
        .limit(1);

      if (bed.length === 0) {
        return NextResponse.json(
          { error: 'Bed not found', code: 'BED_NOT_FOUND' },
          { status: 400 }
        );
      }
    }

    // Validate admissionType if provided
    if (admissionType && !['emergency', 'planned'].includes(admissionType)) {
      return NextResponse.json(
        { error: 'Admission type must be either "emergency" or "planned"', code: 'INVALID_ADMISSION_TYPE' },
        { status: 400 }
      );
    }

    // Validate attendingDoctorId if provided
    if (attendingDoctorId && isNaN(parseInt(attendingDoctorId))) {
      return NextResponse.json(
        { error: 'Attending doctor ID must be a valid number', code: 'INVALID_DOCTOR_ID' },
        { status: 400 }
      );
    }

    // Create admission record
    const newAdmission = await db
      .insert(admissions)
      .values({
        patientId: parseInt(patientId),
        bedId: bedId ? parseInt(bedId) : null,
        admissionDate: admissionDate.trim(),
        admissionTime: admissionTime.trim(),
        admissionType: admissionType ? admissionType.trim() : null,
        attendingDoctorId: attendingDoctorId ? parseInt(attendingDoctorId) : null,
        diagnosis: diagnosis ? diagnosis.trim() : null,
        status: status ? status.trim() : 'admitted',
        dischargeDate: dischargeDate ? dischargeDate.trim() : null,
        dischargeTime: dischargeTime ? dischargeTime.trim() : null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newAdmission[0], { status: 201 });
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

    const body = await request.json();
    const { 
      patientId, 
      bedId, 
      admissionDate, 
      admissionTime, 
      admissionType, 
      attendingDoctorId, 
      diagnosis, 
      status, 
      dischargeDate, 
      dischargeTime 
    } = body;

    // Check if admission exists
    const existingAdmission = await db
      .select()
      .from(admissions)
      .where(eq(admissions.id, parseInt(id)))
      .limit(1);

    if (existingAdmission.length === 0) {
      return NextResponse.json(
        { error: 'Admission not found', code: 'ADMISSION_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate patientId if provided
    if (patientId !== undefined) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json(
          { error: 'Patient ID must be a valid number', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }

      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patient.length === 0) {
        return NextResponse.json(
          { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
          { status: 400 }
        );
      }
    }

    // Validate bed exists if bedId provided
    if (bedId !== undefined && bedId !== null) {
      if (isNaN(parseInt(bedId))) {
        return NextResponse.json(
          { error: 'Bed ID must be a valid number', code: 'INVALID_BED_ID' },
          { status: 400 }
        );
      }

      const bed = await db
        .select()
        .from(beds)
        .where(eq(beds.id, parseInt(bedId)))
        .limit(1);

      if (bed.length === 0) {
        return NextResponse.json(
          { error: 'Bed not found', code: 'BED_NOT_FOUND' },
          { status: 400 }
        );
      }
    }

    // Validate admissionType if provided
    if (admissionType && !['emergency', 'planned'].includes(admissionType)) {
      return NextResponse.json(
        { error: 'Admission type must be either "emergency" or "planned"', code: 'INVALID_ADMISSION_TYPE' },
        { status: 400 }
      );
    }

    // Validate attendingDoctorId if provided
    if (attendingDoctorId !== undefined && attendingDoctorId !== null && isNaN(parseInt(attendingDoctorId))) {
      return NextResponse.json(
        { error: 'Attending doctor ID must be a valid number', code: 'INVALID_DOCTOR_ID' },
        { status: 400 }
      );
    }

    // Build update object with only provided fields
    const updateData: any = {};

    if (patientId !== undefined) updateData.patientId = parseInt(patientId);
    if (bedId !== undefined) updateData.bedId = bedId ? parseInt(bedId) : null;
    if (admissionDate !== undefined) updateData.admissionDate = admissionDate.trim();
    if (admissionTime !== undefined) updateData.admissionTime = admissionTime.trim();
    if (admissionType !== undefined) updateData.admissionType = admissionType ? admissionType.trim() : null;
    if (attendingDoctorId !== undefined) updateData.attendingDoctorId = attendingDoctorId ? parseInt(attendingDoctorId) : null;
    if (diagnosis !== undefined) updateData.diagnosis = diagnosis ? diagnosis.trim() : null;
    if (status !== undefined) updateData.status = status.trim();
    if (dischargeDate !== undefined) updateData.dischargeDate = dischargeDate ? dischargeDate.trim() : null;
    if (dischargeTime !== undefined) updateData.dischargeTime = dischargeTime ? dischargeTime.trim() : null;

    // Update admission
    const updatedAdmission = await db
      .update(admissions)
      .set(updateData)
      .where(eq(admissions.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedAdmission[0], { status: 200 });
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

    // Check if admission exists
    const existingAdmission = await db
      .select()
      .from(admissions)
      .where(eq(admissions.id, parseInt(id)))
      .limit(1);

    if (existingAdmission.length === 0) {
      return NextResponse.json(
        { error: 'Admission not found', code: 'ADMISSION_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete admission
    const deletedAdmission = await db
      .delete(admissions)
      .where(eq(admissions.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Admission deleted successfully',
        deletedRecord: deletedAdmission[0],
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