import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { medicalRecords, patients } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const patientId = searchParams.get('patientId');
    const doctorId = searchParams.get('doctorId');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Single record by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        }, { status: 400 });
      }

      const record = await db.select()
        .from(medicalRecords)
        .where(eq(medicalRecords.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({
          error: 'Medical record not found',
          code: 'RECORD_NOT_FOUND'
        }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with filters
    let query = db.select().from(medicalRecords);

    // Apply filters
    const conditions = [];
    if (patientId) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json({
          error: 'Valid patient ID is required',
          code: 'INVALID_PATIENT_ID'
        }, { status: 400 });
      }
      conditions.push(eq(medicalRecords.patientId, parseInt(patientId)));
    }
    if (doctorId) {
      if (isNaN(parseInt(doctorId))) {
        return NextResponse.json({
          error: 'Valid doctor ID is required',
          code: 'INVALID_DOCTOR_ID'
        }, { status: 400 });
      }
      conditions.push(eq(medicalRecords.doctorId, parseInt(doctorId)));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results, { status: 200 });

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
      doctorId,
      visitDate,
      chiefComplaint,
      vitalSigns,
      allergies,
      pastMedicalHistory,
      familyHistory,
      currentMedications
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json({
        error: 'Patient ID is required',
        code: 'MISSING_PATIENT_ID'
      }, { status: 400 });
    }

    if (isNaN(parseInt(patientId))) {
      return NextResponse.json({
        error: 'Valid patient ID is required',
        code: 'INVALID_PATIENT_ID'
      }, { status: 400 });
    }

    if (!visitDate) {
      return NextResponse.json({
        error: 'Visit date is required',
        code: 'MISSING_VISIT_DATE'
      }, { status: 400 });
    }

    // Validate patient exists
    const patient = await db.select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patient.length === 0) {
      return NextResponse.json({
        error: 'Patient not found',
        code: 'PATIENT_NOT_FOUND'
      }, { status: 404 });
    }

    // Validate doctorId if provided
    if (doctorId && isNaN(parseInt(doctorId))) {
      return NextResponse.json({
        error: 'Valid doctor ID is required',
        code: 'INVALID_DOCTOR_ID'
      }, { status: 400 });
    }

    // Prepare insert data
    const insertData: any = {
      patientId: parseInt(patientId),
      visitDate: visitDate.trim(),
      createdAt: new Date().toISOString()
    };

    if (doctorId) {
      insertData.doctorId = parseInt(doctorId);
    }
    if (chiefComplaint) {
      insertData.chiefComplaint = chiefComplaint.trim();
    }
    if (vitalSigns) {
      insertData.vitalSigns = typeof vitalSigns === 'string' ? vitalSigns : JSON.stringify(vitalSigns);
    }
    if (allergies) {
      insertData.allergies = allergies.trim();
    }
    if (pastMedicalHistory) {
      insertData.pastMedicalHistory = pastMedicalHistory.trim();
    }
    if (familyHistory) {
      insertData.familyHistory = familyHistory.trim();
    }
    if (currentMedications) {
      insertData.currentMedications = currentMedications.trim();
    }

    const newRecord = await db.insert(medicalRecords)
      .values(insertData)
      .returning();

    return NextResponse.json(newRecord[0], { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({
        error: 'Valid ID is required',
        code: 'INVALID_ID'
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(medicalRecords)
      .where(eq(medicalRecords.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({
        error: 'Medical record not found',
        code: 'RECORD_NOT_FOUND'
      }, { status: 404 });
    }

    const body = await request.json();
    const {
      patientId,
      doctorId,
      visitDate,
      chiefComplaint,
      vitalSigns,
      allergies,
      pastMedicalHistory,
      familyHistory,
      currentMedications
    } = body;

    // Validate patientId if provided
    if (patientId) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json({
          error: 'Valid patient ID is required',
          code: 'INVALID_PATIENT_ID'
        }, { status: 400 });
      }

      const patient = await db.select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patient.length === 0) {
        return NextResponse.json({
          error: 'Patient not found',
          code: 'PATIENT_NOT_FOUND'
        }, { status: 404 });
      }
    }

    // Validate doctorId if provided
    if (doctorId && isNaN(parseInt(doctorId))) {
      return NextResponse.json({
        error: 'Valid doctor ID is required',
        code: 'INVALID_DOCTOR_ID'
      }, { status: 400 });
    }

    // Prepare update data
    const updateData: any = {};

    if (patientId !== undefined) {
      updateData.patientId = parseInt(patientId);
    }
    if (doctorId !== undefined) {
      updateData.doctorId = doctorId ? parseInt(doctorId) : null;
    }
    if (visitDate !== undefined) {
      if (!visitDate) {
        return NextResponse.json({
          error: 'Visit date cannot be empty',
          code: 'INVALID_VISIT_DATE'
        }, { status: 400 });
      }
      updateData.visitDate = visitDate.trim();
    }
    if (chiefComplaint !== undefined) {
      updateData.chiefComplaint = chiefComplaint ? chiefComplaint.trim() : null;
    }
    if (vitalSigns !== undefined) {
      updateData.vitalSigns = vitalSigns ? (typeof vitalSigns === 'string' ? vitalSigns : JSON.stringify(vitalSigns)) : null;
    }
    if (allergies !== undefined) {
      updateData.allergies = allergies ? allergies.trim() : null;
    }
    if (pastMedicalHistory !== undefined) {
      updateData.pastMedicalHistory = pastMedicalHistory ? pastMedicalHistory.trim() : null;
    }
    if (familyHistory !== undefined) {
      updateData.familyHistory = familyHistory ? familyHistory.trim() : null;
    }
    if (currentMedications !== undefined) {
      updateData.currentMedications = currentMedications ? currentMedications.trim() : null;
    }

    const updated = await db.update(medicalRecords)
      .set(updateData)
      .where(eq(medicalRecords.id, parseInt(id)))
      .returning();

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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({
        error: 'Valid ID is required',
        code: 'INVALID_ID'
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(medicalRecords)
      .where(eq(medicalRecords.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({
        error: 'Medical record not found',
        code: 'RECORD_NOT_FOUND'
      }, { status: 404 });
    }

    const deleted = await db.delete(medicalRecords)
      .where(eq(medicalRecords.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Medical record deleted successfully',
      record: deleted[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}