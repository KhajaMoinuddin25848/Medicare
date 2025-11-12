import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { wards } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';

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

      const ward = await db.select()
        .from(wards)
        .where(eq(wards.id, parseInt(id)))
        .limit(1);

      if (ward.length === 0) {
        return NextResponse.json({ 
          error: 'Ward not found',
          code: 'WARD_NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(ward[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const wardType = searchParams.get('wardType');
    const floorNumber = searchParams.get('floorNumber');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(wards);

    // Build filter conditions
    const conditions = [];

    if (search) {
      conditions.push(like(wards.wardName, `%${search}%`));
    }

    if (wardType) {
      conditions.push(eq(wards.wardType, wardType));
    }

    if (floorNumber) {
      const floor = parseInt(floorNumber);
      if (!isNaN(floor)) {
        conditions.push(eq(wards.floorNumber, floor));
      }
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = sort === 'wardName' ? wards.wardName :
                      sort === 'floorNumber' ? wards.floorNumber :
                      sort === 'totalBeds' ? wards.totalBeds :
                      sort === 'availableBeds' ? wards.availableBeds :
                      wards.createdAt;

    if (order === 'asc') {
      query = query.orderBy(sortColumn);
    } else {
      query = query.orderBy(desc(sortColumn));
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
    const { wardName, wardType, floorNumber, totalBeds, availableBeds } = body;

    // Validate required fields
    if (!wardName || wardName.trim() === '') {
      return NextResponse.json({ 
        error: "Ward name is required",
        code: "MISSING_WARD_NAME" 
      }, { status: 400 });
    }

    if (totalBeds === undefined || totalBeds === null) {
      return NextResponse.json({ 
        error: "Total beds is required",
        code: "MISSING_TOTAL_BEDS" 
      }, { status: 400 });
    }

    if (availableBeds === undefined || availableBeds === null) {
      return NextResponse.json({ 
        error: "Available beds is required",
        code: "MISSING_AVAILABLE_BEDS" 
      }, { status: 400 });
    }

    // Validate numeric fields
    if (isNaN(parseInt(totalBeds.toString())) || parseInt(totalBeds.toString()) < 0) {
      return NextResponse.json({ 
        error: "Total beds must be a valid non-negative number",
        code: "INVALID_TOTAL_BEDS" 
      }, { status: 400 });
    }

    if (isNaN(parseInt(availableBeds.toString())) || parseInt(availableBeds.toString()) < 0) {
      return NextResponse.json({ 
        error: "Available beds must be a valid non-negative number",
        code: "INVALID_AVAILABLE_BEDS" 
      }, { status: 400 });
    }

    // Validate available beds doesn't exceed total beds
    if (parseInt(availableBeds.toString()) > parseInt(totalBeds.toString())) {
      return NextResponse.json({ 
        error: "Available beds cannot exceed total beds",
        code: "AVAILABLE_BEDS_EXCEEDS_TOTAL" 
      }, { status: 400 });
    }

    // Validate floor number if provided
    if (floorNumber !== undefined && floorNumber !== null && isNaN(parseInt(floorNumber.toString()))) {
      return NextResponse.json({ 
        error: "Floor number must be a valid number",
        code: "INVALID_FLOOR_NUMBER" 
      }, { status: 400 });
    }

    // Validate ward type if provided
    const validWardTypes = ['General', 'ICU', 'CCU', 'Private', 'Semi-Private'];
    if (wardType && !validWardTypes.includes(wardType)) {
      return NextResponse.json({ 
        error: `Ward type must be one of: ${validWardTypes.join(', ')}`,
        code: "INVALID_WARD_TYPE" 
      }, { status: 400 });
    }

    // Prepare insert data
    const insertData: any = {
      wardName: wardName.trim(),
      totalBeds: parseInt(totalBeds.toString()),
      availableBeds: parseInt(availableBeds.toString()),
      createdAt: new Date().toISOString(),
    };

    if (wardType) {
      insertData.wardType = wardType;
    }

    if (floorNumber !== undefined && floorNumber !== null) {
      insertData.floorNumber = parseInt(floorNumber.toString());
    }

    const newWard = await db.insert(wards)
      .values(insertData)
      .returning();

    return NextResponse.json(newWard[0], { status: 201 });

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

    // Check if record exists
    const existingWard = await db.select()
      .from(wards)
      .where(eq(wards.id, parseInt(id)))
      .limit(1);

    if (existingWard.length === 0) {
      return NextResponse.json({ 
        error: 'Ward not found',
        code: 'WARD_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { wardName, wardType, floorNumber, totalBeds, availableBeds } = body;

    // Validate fields if provided
    if (wardName !== undefined && (wardName === null || wardName.trim() === '')) {
      return NextResponse.json({ 
        error: "Ward name cannot be empty",
        code: "INVALID_WARD_NAME" 
      }, { status: 400 });
    }

    if (totalBeds !== undefined && (isNaN(parseInt(totalBeds.toString())) || parseInt(totalBeds.toString()) < 0)) {
      return NextResponse.json({ 
        error: "Total beds must be a valid non-negative number",
        code: "INVALID_TOTAL_BEDS" 
      }, { status: 400 });
    }

    if (availableBeds !== undefined && (isNaN(parseInt(availableBeds.toString())) || parseInt(availableBeds.toString()) < 0)) {
      return NextResponse.json({ 
        error: "Available beds must be a valid non-negative number",
        code: "INVALID_AVAILABLE_BEDS" 
      }, { status: 400 });
    }

    // Validate available beds doesn't exceed total beds
    const finalTotalBeds = totalBeds !== undefined ? parseInt(totalBeds.toString()) : existingWard[0].totalBeds;
    const finalAvailableBeds = availableBeds !== undefined ? parseInt(availableBeds.toString()) : existingWard[0].availableBeds;

    if (finalAvailableBeds > finalTotalBeds) {
      return NextResponse.json({ 
        error: "Available beds cannot exceed total beds",
        code: "AVAILABLE_BEDS_EXCEEDS_TOTAL" 
      }, { status: 400 });
    }

    if (floorNumber !== undefined && floorNumber !== null && isNaN(parseInt(floorNumber.toString()))) {
      return NextResponse.json({ 
        error: "Floor number must be a valid number",
        code: "INVALID_FLOOR_NUMBER" 
      }, { status: 400 });
    }

    const validWardTypes = ['General', 'ICU', 'CCU', 'Private', 'Semi-Private'];
    if (wardType !== undefined && wardType !== null && !validWardTypes.includes(wardType)) {
      return NextResponse.json({ 
        error: `Ward type must be one of: ${validWardTypes.join(', ')}`,
        code: "INVALID_WARD_TYPE" 
      }, { status: 400 });
    }

    // Prepare update data
    const updateData: any = {};

    if (wardName !== undefined) {
      updateData.wardName = wardName.trim();
    }

    if (wardType !== undefined) {
      updateData.wardType = wardType;
    }

    if (floorNumber !== undefined) {
      updateData.floorNumber = floorNumber !== null ? parseInt(floorNumber.toString()) : null;
    }

    if (totalBeds !== undefined) {
      updateData.totalBeds = parseInt(totalBeds.toString());
    }

    if (availableBeds !== undefined) {
      updateData.availableBeds = parseInt(availableBeds.toString());
    }

    const updated = await db.update(wards)
      .set(updateData)
      .where(eq(wards.id, parseInt(id)))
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
    const existingWard = await db.select()
      .from(wards)
      .where(eq(wards.id, parseInt(id)))
      .limit(1);

    if (existingWard.length === 0) {
      return NextResponse.json({ 
        error: 'Ward not found',
        code: 'WARD_NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(wards)
      .where(eq(wards.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Ward deleted successfully',
      ward: deleted[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}