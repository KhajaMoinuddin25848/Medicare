import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { labResults } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    const labOrderId = searchParams.get('labOrderId');
    const status = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Single record retrieval by ID
    if (id) {
      if (isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        }, { status: 400 });
      }

      const result = await db.select()
        .from(labResults)
        .where(eq(labResults.id, parseInt(id)))
        .limit(1);

      if (result.length === 0) {
        return NextResponse.json({ 
          error: 'Lab result not found',
          code: 'NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(result[0], { status: 200 });
    }

    // List with filters
    let query = db.select().from(labResults);

    // Build filter conditions
    const conditions = [];
    
    if (labOrderId) {
      if (isNaN(parseInt(labOrderId))) {
        return NextResponse.json({ 
          error: 'Valid labOrderId is required',
          code: 'INVALID_LAB_ORDER_ID' 
        }, { status: 400 });
      }
      conditions.push(eq(labResults.labOrderId, parseInt(labOrderId)));
    }

    if (status) {
      conditions.push(eq(labResults.status, status));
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
      labOrderId, 
      testName, 
      resultValue, 
      unit, 
      referenceRange, 
      status, 
      verifiedBy, 
      verifiedAt, 
      reportFileUrl 
    } = body;

    // Validate required fields
    if (!labOrderId) {
      return NextResponse.json({ 
        error: 'labOrderId is required',
        code: 'MISSING_LAB_ORDER_ID' 
      }, { status: 400 });
    }

    if (!testName || testName.trim() === '') {
      return NextResponse.json({ 
        error: 'testName is required',
        code: 'MISSING_TEST_NAME' 
      }, { status: 400 });
    }

    if (isNaN(parseInt(labOrderId))) {
      return NextResponse.json({ 
        error: 'labOrderId must be a valid integer',
        code: 'INVALID_LAB_ORDER_ID' 
      }, { status: 400 });
    }

    // Prepare insert data with defaults
    const insertData = {
      labOrderId: parseInt(labOrderId),
      testName: testName.trim(),
      resultValue: resultValue?.trim() || null,
      unit: unit?.trim() || null,
      referenceRange: referenceRange?.trim() || null,
      status: status?.trim() || 'pending',
      verifiedBy: verifiedBy?.trim() || null,
      verifiedAt: verifiedAt || null,
      reportFileUrl: reportFileUrl?.trim() || null,
      createdAt: new Date().toISOString()
    };

    const newResult = await db.insert(labResults)
      .values(insertData)
      .returning();

    return NextResponse.json(newResult[0], { status: 201 });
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
        error: 'Valid ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(labResults)
      .where(eq(labResults.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Lab result not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { 
      labOrderId, 
      testName, 
      resultValue, 
      unit, 
      referenceRange, 
      status, 
      verifiedBy, 
      verifiedAt, 
      reportFileUrl 
    } = body;

    // Prepare update data (only include provided fields)
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (labOrderId !== undefined) {
      if (isNaN(parseInt(labOrderId))) {
        return NextResponse.json({ 
          error: 'labOrderId must be a valid integer',
          code: 'INVALID_LAB_ORDER_ID' 
        }, { status: 400 });
      }
      updateData.labOrderId = parseInt(labOrderId);
    }

    if (testName !== undefined) {
      if (testName.trim() === '') {
        return NextResponse.json({ 
          error: 'testName cannot be empty',
          code: 'INVALID_TEST_NAME' 
        }, { status: 400 });
      }
      updateData.testName = testName.trim();
    }

    if (resultValue !== undefined) {
      updateData.resultValue = resultValue ? resultValue.trim() : null;
    }

    if (unit !== undefined) {
      updateData.unit = unit ? unit.trim() : null;
    }

    if (referenceRange !== undefined) {
      updateData.referenceRange = referenceRange ? referenceRange.trim() : null;
    }

    if (status !== undefined) {
      updateData.status = status.trim();
    }

    if (verifiedBy !== undefined) {
      updateData.verifiedBy = verifiedBy ? verifiedBy.trim() : null;
    }

    if (verifiedAt !== undefined) {
      updateData.verifiedAt = verifiedAt || null;
    }

    if (reportFileUrl !== undefined) {
      updateData.reportFileUrl = reportFileUrl ? reportFileUrl.trim() : null;
    }

    const updated = await db.update(labResults)
      .set(updateData)
      .where(eq(labResults.id, parseInt(id)))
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
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: 'Valid ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(labResults)
      .where(eq(labResults.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Lab result not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(labResults)
      .where(eq(labResults.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Lab result deleted successfully',
      data: deleted[0] 
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}