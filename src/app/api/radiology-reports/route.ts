import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { radiologyReports } from '@/db/schema';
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
        .from(radiologyReports)
        .where(eq(radiologyReports.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ 
          error: 'Radiology report not found',
          code: 'NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const radiologyOrderId = searchParams.get('radiologyOrderId');
    const status = searchParams.get('status');

    let query = db.select().from(radiologyReports);

    // Build filter conditions
    const conditions = [];
    if (radiologyOrderId) {
      conditions.push(eq(radiologyReports.radiologyOrderId, parseInt(radiologyOrderId)));
    }
    if (status) {
      conditions.push(eq(radiologyReports.status, status));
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

    // Validate required fields
    if (!body.radiologyOrderId) {
      return NextResponse.json({ 
        error: "radiologyOrderId is required",
        code: "MISSING_RADIOLOGY_ORDER_ID" 
      }, { status: 400 });
    }

    // Validate radiologyOrderId is a valid integer
    if (isNaN(parseInt(body.radiologyOrderId))) {
      return NextResponse.json({ 
        error: "radiologyOrderId must be a valid integer",
        code: "INVALID_RADIOLOGY_ORDER_ID" 
      }, { status: 400 });
    }

    // Prepare insert data with defaults and system fields
    const insertData = {
      radiologyOrderId: parseInt(body.radiologyOrderId),
      radiologistId: body.radiologistId?.trim() || null,
      findings: body.findings?.trim() || null,
      impression: body.impression?.trim() || null,
      images: body.images || null,
      reportDate: body.reportDate?.trim() || null,
      status: body.status?.trim() || 'draft',
      createdAt: new Date().toISOString()
    };

    const newRecord = await db.insert(radiologyReports)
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();

    // Check if record exists
    const existing = await db.select()
      .from(radiologyReports)
      .where(eq(radiologyReports.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Radiology report not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    // Prepare update data
    const updateData: any = {};

    if (body.radiologyOrderId !== undefined) {
      if (isNaN(parseInt(body.radiologyOrderId))) {
        return NextResponse.json({ 
          error: "radiologyOrderId must be a valid integer",
          code: "INVALID_RADIOLOGY_ORDER_ID" 
        }, { status: 400 });
      }
      updateData.radiologyOrderId = parseInt(body.radiologyOrderId);
    }
    if (body.radiologistId !== undefined) {
      updateData.radiologistId = body.radiologistId?.trim() || null;
    }
    if (body.findings !== undefined) {
      updateData.findings = body.findings?.trim() || null;
    }
    if (body.impression !== undefined) {
      updateData.impression = body.impression?.trim() || null;
    }
    if (body.images !== undefined) {
      updateData.images = body.images || null;
    }
    if (body.reportDate !== undefined) {
      updateData.reportDate = body.reportDate?.trim() || null;
    }
    if (body.status !== undefined) {
      updateData.status = body.status?.trim() || 'draft';
    }

    const updated = await db.update(radiologyReports)
      .set(updateData)
      .where(eq(radiologyReports.id, parseInt(id)))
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(radiologyReports)
      .where(eq(radiologyReports.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Radiology report not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(radiologyReports)
      .where(eq(radiologyReports.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Radiology report deleted successfully',
      record: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}