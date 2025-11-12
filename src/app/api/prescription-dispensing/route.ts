import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { prescriptionDispensing, prescriptions, patients } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record retrieval
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const record = await db.select()
        .from(prescriptionDispensing)
        .where(eq(prescriptionDispensing.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ 
          error: 'Dispensing record not found',
          code: 'RECORD_NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const prescriptionId = searchParams.get('prescriptionId');
    const patientId = searchParams.get('patientId');
    const status = searchParams.get('status');

    let query = db.select().from(prescriptionDispensing);

    // Build filter conditions
    const conditions = [];
    if (prescriptionId) {
      conditions.push(eq(prescriptionDispensing.prescriptionId, parseInt(prescriptionId)));
    }
    if (patientId) {
      conditions.push(eq(prescriptionDispensing.patientId, parseInt(patientId)));
    }
    if (status) {
      conditions.push(eq(prescriptionDispensing.status, status));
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
    const { prescriptionId, patientId, medicationName, quantity, dispensedBy, dispensedDate, amount, status } = body;

    // Validate required fields
    if (!prescriptionId) {
      return NextResponse.json({ 
        error: "Prescription ID is required",
        code: "MISSING_PRESCRIPTION_ID" 
      }, { status: 400 });
    }

    if (!patientId) {
      return NextResponse.json({ 
        error: "Patient ID is required",
        code: "MISSING_PATIENT_ID" 
      }, { status: 400 });
    }

    if (!medicationName || medicationName.trim() === '') {
      return NextResponse.json({ 
        error: "Medication name is required",
        code: "MISSING_MEDICATION_NAME" 
      }, { status: 400 });
    }

    if (!quantity || quantity <= 0) {
      return NextResponse.json({ 
        error: "Valid quantity is required",
        code: "INVALID_QUANTITY" 
      }, { status: 400 });
    }

    // Validate prescriptionId is valid integer
    if (isNaN(parseInt(prescriptionId))) {
      return NextResponse.json({ 
        error: "Valid prescription ID is required",
        code: "INVALID_PRESCRIPTION_ID" 
      }, { status: 400 });
    }

    // Validate patientId is valid integer
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json({ 
        error: "Valid patient ID is required",
        code: "INVALID_PATIENT_ID" 
      }, { status: 400 });
    }

    // Verify prescription exists
    const prescriptionExists = await db.select()
      .from(prescriptions)
      .where(eq(prescriptions.id, parseInt(prescriptionId)))
      .limit(1);

    if (prescriptionExists.length === 0) {
      return NextResponse.json({ 
        error: "Prescription not found",
        code: "PRESCRIPTION_NOT_FOUND" 
      }, { status: 404 });
    }

    // Verify patient exists
    const patientExists = await db.select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patientExists.length === 0) {
      return NextResponse.json({ 
        error: "Patient not found",
        code: "PATIENT_NOT_FOUND" 
      }, { status: 404 });
    }

    // Create dispensing record
    const newRecord = await db.insert(prescriptionDispensing)
      .values({
        prescriptionId: parseInt(prescriptionId),
        patientId: parseInt(patientId),
        medicationName: medicationName.trim(),
        quantity: parseInt(quantity),
        dispensedBy: dispensedBy ? dispensedBy.trim() : null,
        dispensedDate: dispensedDate || null,
        amount: amount ? parseFloat(amount) : null,
        status: status || 'pending',
        createdAt: new Date().toISOString()
      })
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
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existingRecord = await db.select()
      .from(prescriptionDispensing)
      .where(eq(prescriptionDispensing.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json({ 
        error: 'Dispensing record not found',
        code: 'RECORD_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { prescriptionId, patientId, medicationName, quantity, dispensedBy, dispensedDate, amount, status } = body;

    // Build update object with only provided fields
    const updates: any = {};

    if (prescriptionId !== undefined) {
      if (isNaN(parseInt(prescriptionId))) {
        return NextResponse.json({ 
          error: "Valid prescription ID is required",
          code: "INVALID_PRESCRIPTION_ID" 
        }, { status: 400 });
      }

      // Verify prescription exists
      const prescriptionExists = await db.select()
        .from(prescriptions)
        .where(eq(prescriptions.id, parseInt(prescriptionId)))
        .limit(1);

      if (prescriptionExists.length === 0) {
        return NextResponse.json({ 
          error: "Prescription not found",
          code: "PRESCRIPTION_NOT_FOUND" 
        }, { status: 404 });
      }

      updates.prescriptionId = parseInt(prescriptionId);
    }

    if (patientId !== undefined) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json({ 
          error: "Valid patient ID is required",
          code: "INVALID_PATIENT_ID" 
        }, { status: 400 });
      }

      // Verify patient exists
      const patientExists = await db.select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patientExists.length === 0) {
        return NextResponse.json({ 
          error: "Patient not found",
          code: "PATIENT_NOT_FOUND" 
        }, { status: 404 });
      }

      updates.patientId = parseInt(patientId);
    }

    if (medicationName !== undefined) {
      if (!medicationName || medicationName.trim() === '') {
        return NextResponse.json({ 
          error: "Medication name cannot be empty",
          code: "INVALID_MEDICATION_NAME" 
        }, { status: 400 });
      }
      updates.medicationName = medicationName.trim();
    }

    if (quantity !== undefined) {
      if (quantity <= 0) {
        return NextResponse.json({ 
          error: "Valid quantity is required",
          code: "INVALID_QUANTITY" 
        }, { status: 400 });
      }
      updates.quantity = parseInt(quantity);
    }

    if (dispensedBy !== undefined) {
      updates.dispensedBy = dispensedBy ? dispensedBy.trim() : null;
    }

    if (dispensedDate !== undefined) {
      updates.dispensedDate = dispensedDate || null;
    }

    if (amount !== undefined) {
      updates.amount = amount ? parseFloat(amount) : null;
    }

    if (status !== undefined) {
      updates.status = status;
    }

    // Update the record
    const updated = await db.update(prescriptionDispensing)
      .set(updates)
      .where(eq(prescriptionDispensing.id, parseInt(id)))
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
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existingRecord = await db.select()
      .from(prescriptionDispensing)
      .where(eq(prescriptionDispensing.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json({ 
        error: 'Dispensing record not found',
        code: 'RECORD_NOT_FOUND' 
      }, { status: 404 });
    }

    // Delete the record
    const deleted = await db.delete(prescriptionDispensing)
      .where(eq(prescriptionDispensing.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Dispensing record deleted successfully',
      record: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}