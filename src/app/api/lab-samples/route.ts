import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { labSamples, labOrders } from '@/db/schema';
import { eq, like, and } from 'drizzle-orm';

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

      const sample = await db.select()
        .from(labSamples)
        .where(eq(labSamples.id, parseInt(id)))
        .limit(1);

      if (sample.length === 0) {
        return NextResponse.json({ 
          error: 'Lab sample not found',
          code: 'SAMPLE_NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(sample[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const labOrderId = searchParams.get('labOrderId');
    const status = searchParams.get('status');

    let query = db.select().from(labSamples);

    // Build filter conditions
    const conditions = [];

    if (search) {
      conditions.push(like(labSamples.sampleBarcode, `%${search}%`));
    }

    if (labOrderId) {
      const parsedLabOrderId = parseInt(labOrderId);
      if (!isNaN(parsedLabOrderId)) {
        conditions.push(eq(labSamples.labOrderId, parsedLabOrderId));
      }
    }

    if (status) {
      conditions.push(eq(labSamples.status, status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const samples = await query.limit(limit).offset(offset);

    return NextResponse.json(samples, { status: 200 });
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
    const { labOrderId, sampleBarcode, collectionDate, collectionTime, collectedBy, sampleType, status } = body;

    // Validate required fields
    if (!labOrderId) {
      return NextResponse.json({ 
        error: "Lab order ID is required",
        code: "MISSING_LAB_ORDER_ID" 
      }, { status: 400 });
    }

    if (!sampleBarcode || sampleBarcode.trim() === '') {
      return NextResponse.json({ 
        error: "Sample barcode is required",
        code: "MISSING_SAMPLE_BARCODE" 
      }, { status: 400 });
    }

    if (!collectionDate || collectionDate.trim() === '') {
      return NextResponse.json({ 
        error: "Collection date is required",
        code: "MISSING_COLLECTION_DATE" 
      }, { status: 400 });
    }

    if (!collectionTime || collectionTime.trim() === '') {
      return NextResponse.json({ 
        error: "Collection time is required",
        code: "MISSING_COLLECTION_TIME" 
      }, { status: 400 });
    }

    // Validate labOrderId is a valid integer
    const parsedLabOrderId = parseInt(labOrderId);
    if (isNaN(parsedLabOrderId)) {
      return NextResponse.json({ 
        error: "Lab order ID must be a valid integer",
        code: "INVALID_LAB_ORDER_ID" 
      }, { status: 400 });
    }

    // Verify that the lab order exists
    const labOrder = await db.select()
      .from(labOrders)
      .where(eq(labOrders.id, parsedLabOrderId))
      .limit(1);

    if (labOrder.length === 0) {
      return NextResponse.json({ 
        error: "Lab order not found",
        code: "LAB_ORDER_NOT_FOUND" 
      }, { status: 400 });
    }

    // Check if sample barcode already exists
    const existingBarcode = await db.select()
      .from(labSamples)
      .where(eq(labSamples.sampleBarcode, sampleBarcode.trim()))
      .limit(1);

    if (existingBarcode.length > 0) {
      return NextResponse.json({ 
        error: "Sample barcode already exists",
        code: "DUPLICATE_SAMPLE_BARCODE" 
      }, { status: 400 });
    }

    // Create new lab sample
    const newSample = await db.insert(labSamples)
      .values({
        labOrderId: parsedLabOrderId,
        sampleBarcode: sampleBarcode.trim(),
        collectionDate: collectionDate.trim(),
        collectionTime: collectionTime.trim(),
        collectedBy: collectedBy?.trim() || null,
        sampleType: sampleType?.trim() || null,
        status: status?.trim() || 'collected',
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newSample[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    
    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json({ 
        error: "Sample barcode already exists",
        code: "DUPLICATE_SAMPLE_BARCODE" 
      }, { status: 400 });
    }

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

    const parsedId = parseInt(id);

    // Check if record exists
    const existingSample = await db.select()
      .from(labSamples)
      .where(eq(labSamples.id, parsedId))
      .limit(1);

    if (existingSample.length === 0) {
      return NextResponse.json({ 
        error: 'Lab sample not found',
        code: 'SAMPLE_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { labOrderId, sampleBarcode, collectionDate, collectionTime, collectedBy, sampleType, status } = body;

    // Prepare update object with only provided fields
    const updates: any = {};

    if (labOrderId !== undefined) {
      const parsedLabOrderId = parseInt(labOrderId);
      if (isNaN(parsedLabOrderId)) {
        return NextResponse.json({ 
          error: "Lab order ID must be a valid integer",
          code: "INVALID_LAB_ORDER_ID" 
        }, { status: 400 });
      }

      // Verify that the lab order exists
      const labOrder = await db.select()
        .from(labOrders)
        .where(eq(labOrders.id, parsedLabOrderId))
        .limit(1);

      if (labOrder.length === 0) {
        return NextResponse.json({ 
          error: "Lab order not found",
          code: "LAB_ORDER_NOT_FOUND" 
        }, { status: 400 });
      }

      updates.labOrderId = parsedLabOrderId;
    }

    if (sampleBarcode !== undefined) {
      if (sampleBarcode.trim() === '') {
        return NextResponse.json({ 
          error: "Sample barcode cannot be empty",
          code: "INVALID_SAMPLE_BARCODE" 
        }, { status: 400 });
      }

      // Check if barcode already exists for a different record
      const existingBarcode = await db.select()
        .from(labSamples)
        .where(eq(labSamples.sampleBarcode, sampleBarcode.trim()))
        .limit(1);

      if (existingBarcode.length > 0 && existingBarcode[0].id !== parsedId) {
        return NextResponse.json({ 
          error: "Sample barcode already exists",
          code: "DUPLICATE_SAMPLE_BARCODE" 
        }, { status: 400 });
      }

      updates.sampleBarcode = sampleBarcode.trim();
    }

    if (collectionDate !== undefined) {
      if (collectionDate.trim() === '') {
        return NextResponse.json({ 
          error: "Collection date cannot be empty",
          code: "INVALID_COLLECTION_DATE" 
        }, { status: 400 });
      }
      updates.collectionDate = collectionDate.trim();
    }

    if (collectionTime !== undefined) {
      if (collectionTime.trim() === '') {
        return NextResponse.json({ 
          error: "Collection time cannot be empty",
          code: "INVALID_COLLECTION_TIME" 
        }, { status: 400 });
      }
      updates.collectionTime = collectionTime.trim();
    }

    if (collectedBy !== undefined) {
      updates.collectedBy = collectedBy?.trim() || null;
    }

    if (sampleType !== undefined) {
      updates.sampleType = sampleType?.trim() || null;
    }

    if (status !== undefined) {
      updates.status = status.trim();
    }

    // Update the record
    const updatedSample = await db.update(labSamples)
      .set(updates)
      .where(eq(labSamples.id, parsedId))
      .returning();

    return NextResponse.json(updatedSample[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    
    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json({ 
        error: "Sample barcode already exists",
        code: "DUPLICATE_SAMPLE_BARCODE" 
      }, { status: 400 });
    }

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

    const parsedId = parseInt(id);

    // Check if record exists
    const existingSample = await db.select()
      .from(labSamples)
      .where(eq(labSamples.id, parsedId))
      .limit(1);

    if (existingSample.length === 0) {
      return NextResponse.json({ 
        error: 'Lab sample not found',
        code: 'SAMPLE_NOT_FOUND' 
      }, { status: 404 });
    }

    // Delete the record
    const deletedSample = await db.delete(labSamples)
      .where(eq(labSamples.id, parsedId))
      .returning();

    return NextResponse.json({ 
      message: 'Lab sample deleted successfully',
      deletedSample: deletedSample[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}