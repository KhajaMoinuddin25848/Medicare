import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { patientInsurance, patients, insuranceProviders } from '@/db/schema';
import { eq, and, or, like } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const patientId = searchParams.get('patientId');
    const providerId = searchParams.get('providerId');
    const status = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Single record by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const record = await db
        .select()
        .from(patientInsurance)
        .where(eq(patientInsurance.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Patient insurance record not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with filters
    let query = db.select().from(patientInsurance);

    const conditions = [];

    if (patientId) {
      const parsedPatientId = parseInt(patientId);
      if (!isNaN(parsedPatientId)) {
        conditions.push(eq(patientInsurance.patientId, parsedPatientId));
      }
    }

    if (providerId) {
      const parsedProviderId = parseInt(providerId);
      if (!isNaN(parsedProviderId)) {
        conditions.push(eq(patientInsurance.providerId, parsedProviderId));
      }
    }

    if (status) {
      conditions.push(eq(patientInsurance.status, status));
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

    // Validate required fields
    if (!body.patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!body.providerId) {
      return NextResponse.json(
        { error: 'Provider ID is required', code: 'MISSING_PROVIDER_ID' },
        { status: 400 }
      );
    }

    if (!body.policyNumber || body.policyNumber.trim() === '') {
      return NextResponse.json(
        { error: 'Policy number is required', code: 'MISSING_POLICY_NUMBER' },
        { status: 400 }
      );
    }

    if (!body.policyHolderName || body.policyHolderName.trim() === '') {
      return NextResponse.json(
        { error: 'Policy holder name is required', code: 'MISSING_POLICY_HOLDER_NAME' },
        { status: 400 }
      );
    }

    // Validate patientId is a valid integer
    const parsedPatientId = parseInt(body.patientId);
    if (isNaN(parsedPatientId)) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    // Validate providerId is a valid integer
    const parsedProviderId = parseInt(body.providerId);
    if (isNaN(parsedProviderId)) {
      return NextResponse.json(
        { error: 'Provider ID must be a valid integer', code: 'INVALID_PROVIDER_ID' },
        { status: 400 }
      );
    }

    // Verify patient exists
    const patientExists = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parsedPatientId))
      .limit(1);

    if (patientExists.length === 0) {
      return NextResponse.json(
        { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Verify insurance provider exists
    const providerExists = await db
      .select()
      .from(insuranceProviders)
      .where(eq(insuranceProviders.id, parsedProviderId))
      .limit(1);

    if (providerExists.length === 0) {
      return NextResponse.json(
        { error: 'Insurance provider not found', code: 'PROVIDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Prepare insert data
    const insertData = {
      patientId: parsedPatientId,
      providerId: parsedProviderId,
      policyNumber: body.policyNumber.trim(),
      policyHolderName: body.policyHolderName.trim(),
      relationship: body.relationship?.trim() || null,
      coverageStartDate: body.coverageStartDate || null,
      coverageEndDate: body.coverageEndDate || null,
      status: body.status || 'active',
      createdAt: new Date().toISOString(),
    };

    const newRecord = await db
      .insert(patientInsurance)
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

    const parsedId = parseInt(id);

    // Check if record exists
    const existingRecord = await db
      .select()
      .from(patientInsurance)
      .where(eq(patientInsurance.id, parsedId))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { error: 'Patient insurance record not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Validate and prepare update data
    const updates: any = {};

    if (body.patientId !== undefined) {
      const parsedPatientId = parseInt(body.patientId);
      if (isNaN(parsedPatientId)) {
        return NextResponse.json(
          { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }

      // Verify patient exists
      const patientExists = await db
        .select()
        .from(patients)
        .where(eq(patients.id, parsedPatientId))
        .limit(1);

      if (patientExists.length === 0) {
        return NextResponse.json(
          { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
          { status: 404 }
        );
      }

      updates.patientId = parsedPatientId;
    }

    if (body.providerId !== undefined) {
      const parsedProviderId = parseInt(body.providerId);
      if (isNaN(parsedProviderId)) {
        return NextResponse.json(
          { error: 'Provider ID must be a valid integer', code: 'INVALID_PROVIDER_ID' },
          { status: 400 }
        );
      }

      // Verify insurance provider exists
      const providerExists = await db
        .select()
        .from(insuranceProviders)
        .where(eq(insuranceProviders.id, parsedProviderId))
        .limit(1);

      if (providerExists.length === 0) {
        return NextResponse.json(
          { error: 'Insurance provider not found', code: 'PROVIDER_NOT_FOUND' },
          { status: 404 }
        );
      }

      updates.providerId = parsedProviderId;
    }

    if (body.policyNumber !== undefined) {
      if (body.policyNumber.trim() === '') {
        return NextResponse.json(
          { error: 'Policy number cannot be empty', code: 'EMPTY_POLICY_NUMBER' },
          { status: 400 }
        );
      }
      updates.policyNumber = body.policyNumber.trim();
    }

    if (body.policyHolderName !== undefined) {
      if (body.policyHolderName.trim() === '') {
        return NextResponse.json(
          { error: 'Policy holder name cannot be empty', code: 'EMPTY_POLICY_HOLDER_NAME' },
          { status: 400 }
        );
      }
      updates.policyHolderName = body.policyHolderName.trim();
    }

    if (body.relationship !== undefined) {
      updates.relationship = body.relationship?.trim() || null;
    }

    if (body.coverageStartDate !== undefined) {
      updates.coverageStartDate = body.coverageStartDate || null;
    }

    if (body.coverageEndDate !== undefined) {
      updates.coverageEndDate = body.coverageEndDate || null;
    }

    if (body.status !== undefined) {
      updates.status = body.status;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No fields to update', code: 'NO_UPDATE_FIELDS' },
        { status: 400 }
      );
    }

    const updatedRecord = await db
      .update(patientInsurance)
      .set(updates)
      .where(eq(patientInsurance.id, parsedId))
      .returning();

    return NextResponse.json(updatedRecord[0], { status: 200 });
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

    const parsedId = parseInt(id);

    // Check if record exists
    const existingRecord = await db
      .select()
      .from(patientInsurance)
      .where(eq(patientInsurance.id, parsedId))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { error: 'Patient insurance record not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(patientInsurance)
      .where(eq(patientInsurance.id, parsedId))
      .returning();

    return NextResponse.json(
      {
        message: 'Patient insurance record deleted successfully',
        record: deleted[0],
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