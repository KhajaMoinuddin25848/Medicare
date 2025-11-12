import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { soapNotes } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const medicalRecordId = searchParams.get('medicalRecordId');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Single record retrieval
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { 
            error: 'Valid ID is required',
            code: 'INVALID_ID'
          },
          { status: 400 }
        );
      }

      const record = await db.select()
        .from(soapNotes)
        .where(eq(soapNotes.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { 
            error: 'SOAP note not found',
            code: 'NOT_FOUND'
          },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with optional filtering
    let query = db.select().from(soapNotes);

    if (medicalRecordId) {
      if (isNaN(parseInt(medicalRecordId))) {
        return NextResponse.json(
          { 
            error: 'Valid medical record ID is required',
            code: 'INVALID_MEDICAL_RECORD_ID'
          },
          { status: 400 }
        );
      }
      query = query.where(eq(soapNotes.medicalRecordId, parseInt(medicalRecordId)));
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error as Error).message 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { medicalRecordId, subjective, objective, assessment, plan } = body;

    // Validate required field
    if (!medicalRecordId) {
      return NextResponse.json(
        { 
          error: 'Medical record ID is required',
          code: 'MISSING_MEDICAL_RECORD_ID'
        },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(medicalRecordId))) {
      return NextResponse.json(
        { 
          error: 'Valid medical record ID is required',
          code: 'INVALID_MEDICAL_RECORD_ID'
        },
        { status: 400 }
      );
    }

    // Create new SOAP note
    const newSoapNote = await db.insert(soapNotes)
      .values({
        medicalRecordId: parseInt(medicalRecordId),
        subjective: subjective || null,
        objective: objective || null,
        assessment: assessment || null,
        plan: plan || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newSoapNote[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error as Error).message 
      },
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
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    // Check if record exists
    const existingRecord = await db.select()
      .from(soapNotes)
      .where(eq(soapNotes.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { 
          error: 'SOAP note not found',
          code: 'NOT_FOUND'
        },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { medicalRecordId, subjective, objective, assessment, plan } = body;

    // Build update object with only provided fields
    const updateData: any = {};

    if (medicalRecordId !== undefined) {
      if (isNaN(parseInt(medicalRecordId))) {
        return NextResponse.json(
          { 
            error: 'Valid medical record ID is required',
            code: 'INVALID_MEDICAL_RECORD_ID'
          },
          { status: 400 }
        );
      }
      updateData.medicalRecordId = parseInt(medicalRecordId);
    }

    if (subjective !== undefined) updateData.subjective = subjective;
    if (objective !== undefined) updateData.objective = objective;
    if (assessment !== undefined) updateData.assessment = assessment;
    if (plan !== undefined) updateData.plan = plan;

    // Update the record
    const updated = await db.update(soapNotes)
      .set(updateData)
      .where(eq(soapNotes.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error as Error).message 
      },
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
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    // Check if record exists
    const existingRecord = await db.select()
      .from(soapNotes)
      .where(eq(soapNotes.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { 
          error: 'SOAP note not found',
          code: 'NOT_FOUND'
        },
        { status: 404 }
      );
    }

    // Delete the record
    const deleted = await db.delete(soapNotes)
      .where(eq(soapNotes.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      { 
        message: 'SOAP note deleted successfully',
        deletedRecord: deleted[0]
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error as Error).message 
      },
      { status: 500 }
    );
  }
}