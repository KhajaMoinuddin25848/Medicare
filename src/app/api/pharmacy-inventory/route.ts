import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { pharmacyInventory } from '@/db/schema';
import { eq, like, or, and, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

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

      const record = await db
        .select()
        .from(pharmacyInventory)
        .where(eq(pharmacyInventory.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Inventory item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination, search, and filtering
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(pharmacyInventory);

    // Build conditions array
    const conditions = [];

    // Search functionality
    if (search) {
      conditions.push(
        or(
          like(pharmacyInventory.medicationName, `%${search}%`),
          like(pharmacyInventory.genericName, `%${search}%`)
        )
      );
    }

    // Category filter
    if (category) {
      conditions.push(eq(pharmacyInventory.category, category));
    }

    // Apply conditions if any exist
    if (conditions.length > 0) {
      query = query.where(conditions.length === 1 ? conditions[0] : and(...conditions));
    }

    // Apply sorting
    const sortColumn = pharmacyInventory[sort as keyof typeof pharmacyInventory] || pharmacyInventory.createdAt;
    query = order === 'asc' 
      ? query.orderBy(sortColumn)
      : query.orderBy(desc(sortColumn));

    // Apply pagination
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
    if (!body.medicationName) {
      return NextResponse.json(
        { 
          error: 'Medication name is required',
          code: 'MISSING_MEDICATION_NAME' 
        },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedData = {
      medicationName: body.medicationName.trim(),
      genericName: body.genericName?.trim() || null,
      category: body.category?.trim() || null,
      dosageForm: body.dosageForm?.trim() || null,
      strength: body.strength?.trim() || null,
      quantity: body.quantity ?? 0,
      unit: body.unit?.trim() || null,
      reorderLevel: body.reorderLevel || null,
      expiryDate: body.expiryDate || null,
      batchNumber: body.batchNumber?.trim() || null,
      supplierId: body.supplierId || null,
      unitPrice: body.unitPrice || null,
      createdAt: new Date().toISOString(),
    };

    // Validate quantity is not negative
    if (sanitizedData.quantity < 0) {
      return NextResponse.json(
        { 
          error: 'Quantity cannot be negative',
          code: 'INVALID_QUANTITY' 
        },
        { status: 400 }
      );
    }

    // Validate unitPrice is not negative if provided
    if (sanitizedData.unitPrice !== null && sanitizedData.unitPrice < 0) {
      return NextResponse.json(
        { 
          error: 'Unit price cannot be negative',
          code: 'INVALID_UNIT_PRICE' 
        },
        { status: 400 }
      );
    }

    const newRecord = await db
      .insert(pharmacyInventory)
      .values(sanitizedData)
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

    // Validate ID parameter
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
    const existing = await db
      .select()
      .from(pharmacyInventory)
      .where(eq(pharmacyInventory.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Inventory item not found' },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Build update object with only provided fields
    const updates: Record<string, any> = {};

    if (body.medicationName !== undefined) {
      if (!body.medicationName.trim()) {
        return NextResponse.json(
          { 
            error: 'Medication name cannot be empty',
            code: 'INVALID_MEDICATION_NAME' 
          },
          { status: 400 }
        );
      }
      updates.medicationName = body.medicationName.trim();
    }

    if (body.genericName !== undefined) {
      updates.genericName = body.genericName?.trim() || null;
    }

    if (body.category !== undefined) {
      updates.category = body.category?.trim() || null;
    }

    if (body.dosageForm !== undefined) {
      updates.dosageForm = body.dosageForm?.trim() || null;
    }

    if (body.strength !== undefined) {
      updates.strength = body.strength?.trim() || null;
    }

    if (body.quantity !== undefined) {
      if (body.quantity < 0) {
        return NextResponse.json(
          { 
            error: 'Quantity cannot be negative',
            code: 'INVALID_QUANTITY' 
          },
          { status: 400 }
        );
      }
      updates.quantity = body.quantity;
    }

    if (body.unit !== undefined) {
      updates.unit = body.unit?.trim() || null;
    }

    if (body.reorderLevel !== undefined) {
      updates.reorderLevel = body.reorderLevel || null;
    }

    if (body.expiryDate !== undefined) {
      updates.expiryDate = body.expiryDate || null;
    }

    if (body.batchNumber !== undefined) {
      updates.batchNumber = body.batchNumber?.trim() || null;
    }

    if (body.supplierId !== undefined) {
      updates.supplierId = body.supplierId || null;
    }

    if (body.unitPrice !== undefined) {
      if (body.unitPrice !== null && body.unitPrice < 0) {
        return NextResponse.json(
          { 
            error: 'Unit price cannot be negative',
            code: 'INVALID_UNIT_PRICE' 
          },
          { status: 400 }
        );
      }
      updates.unitPrice = body.unitPrice || null;
    }

    const updated = await db
      .update(pharmacyInventory)
      .set(updates)
      .where(eq(pharmacyInventory.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        },
        { status: 400 }
      );
    }

    // Check if record exists before deleting
    const existing = await db
      .select()
      .from(pharmacyInventory)
      .where(eq(pharmacyInventory.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Inventory item not found' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(pharmacyInventory)
      .where(eq(pharmacyInventory.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Inventory item deleted successfully',
        deletedRecord: deleted[0]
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