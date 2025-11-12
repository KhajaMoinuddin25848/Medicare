import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { beds, wards } from '@/db/schema';
import { eq, like, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const bed = await db.select()
        .from(beds)
        .where(eq(beds.id, parseInt(id)))
        .limit(1);

      if (bed.length === 0) {
        return NextResponse.json({ 
          error: 'Bed not found',
          code: 'BED_NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(bed[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const wardId = searchParams.get('wardId');
    const status = searchParams.get('status');

    let query = db.select().from(beds);

    // Build where conditions
    const conditions = [];

    if (wardId) {
      conditions.push(eq(beds.wardId, parseInt(wardId)));
    }

    if (status) {
      conditions.push(eq(beds.status, status));
    }

    if (search) {
      conditions.push(like(beds.bedNumber, `%${search}%`));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { wardId, bedNumber, bedType, status } = body;

    // Validate required fields
    if (!wardId) {
      return NextResponse.json({ 
        error: "wardId is required",
        code: "MISSING_WARD_ID" 
      }, { status: 400 });
    }

    if (!bedNumber) {
      return NextResponse.json({ 
        error: "bedNumber is required",
        code: "MISSING_BED_NUMBER" 
      }, { status: 400 });
    }

    // Validate wardId is valid integer
    if (isNaN(parseInt(wardId))) {
      return NextResponse.json({ 
        error: "wardId must be a valid integer",
        code: "INVALID_WARD_ID" 
      }, { status: 400 });
    }

    // Verify ward exists
    const ward = await db.select()
      .from(wards)
      .where(eq(wards.id, parseInt(wardId)))
      .limit(1);

    if (ward.length === 0) {
      return NextResponse.json({ 
        error: "Ward not found",
        code: "WARD_NOT_FOUND" 
      }, { status: 404 });
    }

    // Sanitize inputs
    const sanitizedBedNumber = bedNumber.trim();
    const sanitizedBedType = bedType ? bedType.trim() : null;
    const sanitizedStatus = status ? status.trim() : 'available';

    // Create new bed
    const newBed = await db.insert(beds)
      .values({
        wardId: parseInt(wardId),
        bedNumber: sanitizedBedNumber,
        bedType: sanitizedBedType,
        status: sanitizedStatus,
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newBed[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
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

    // Check if bed exists
    const existingBed = await db.select()
      .from(beds)
      .where(eq(beds.id, parseInt(id)))
      .limit(1);

    if (existingBed.length === 0) {
      return NextResponse.json({ 
        error: 'Bed not found',
        code: 'BED_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { wardId, bedNumber, bedType, status } = body;

    // Build update object with only provided fields
    const updates: any = {};

    if (wardId !== undefined) {
      if (isNaN(parseInt(wardId))) {
        return NextResponse.json({ 
          error: "wardId must be a valid integer",
          code: "INVALID_WARD_ID" 
        }, { status: 400 });
      }

      // Verify ward exists
      const ward = await db.select()
        .from(wards)
        .where(eq(wards.id, parseInt(wardId)))
        .limit(1);

      if (ward.length === 0) {
        return NextResponse.json({ 
          error: "Ward not found",
          code: "WARD_NOT_FOUND" 
        }, { status: 404 });
      }

      updates.wardId = parseInt(wardId);
    }

    if (bedNumber !== undefined) {
      updates.bedNumber = bedNumber.trim();
    }

    if (bedType !== undefined) {
      updates.bedType = bedType ? bedType.trim() : null;
    }

    if (status !== undefined) {
      updates.status = status.trim();
    }

    // Update bed
    const updated = await db.update(beds)
      .set(updates)
      .where(eq(beds.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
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

    // Check if bed exists
    const existingBed = await db.select()
      .from(beds)
      .where(eq(beds.id, parseInt(id)))
      .limit(1);

    if (existingBed.length === 0) {
      return NextResponse.json({ 
        error: 'Bed not found',
        code: 'BED_NOT_FOUND' 
      }, { status: 404 });
    }

    // Delete bed
    const deleted = await db.delete(beds)
      .where(eq(beds.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Bed deleted successfully',
      bed: deleted[0] 
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}