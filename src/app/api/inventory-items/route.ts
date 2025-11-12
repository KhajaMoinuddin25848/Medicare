import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inventoryItems } from '@/db/schema';
import { eq, like, or, and } from 'drizzle-orm';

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

      const record = await db.select()
        .from(inventoryItems)
        .where(eq(inventoryItems.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Inventory item not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0]);
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const categoryId = searchParams.get('categoryId');
    const status = searchParams.get('status');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(inventoryItems);

    // Build where conditions
    const conditions = [];

    if (search) {
      conditions.push(
        or(
          like(inventoryItems.itemName, `%${search}%`),
          like(inventoryItems.itemCode, `%${search}%`)
        )
      );
    }

    if (categoryId) {
      conditions.push(eq(inventoryItems.categoryId, parseInt(categoryId)));
    }

    if (status) {
      conditions.push(eq(inventoryItems.status, status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = inventoryItems[sort as keyof typeof inventoryItems] || inventoryItems.createdAt;
    query = order === 'asc' 
      ? query.orderBy(sortColumn)
      : query.orderBy(sortColumn);

    // Apply pagination
    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results);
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
    const { 
      categoryId,
      itemName, 
      itemCode, 
      quantity, 
      unit, 
      reorderLevel, 
      location, 
      status 
    } = body;

    // Validate required fields
    if (!itemName || itemName.trim() === '') {
      return NextResponse.json(
        { 
          error: 'Item name is required',
          code: 'MISSING_ITEM_NAME' 
        },
        { status: 400 }
      );
    }

    if (!itemCode || itemCode.trim() === '') {
      return NextResponse.json(
        { 
          error: 'Item code is required',
          code: 'MISSING_ITEM_CODE' 
        },
        { status: 400 }
      );
    }

    // Check if itemCode already exists
    const existingItem = await db.select()
      .from(inventoryItems)
      .where(eq(inventoryItems.itemCode, itemCode.trim()))
      .limit(1);

    if (existingItem.length > 0) {
      return NextResponse.json(
        { 
          error: 'Item code already exists',
          code: 'DUPLICATE_ITEM_CODE' 
        },
        { status: 400 }
      );
    }

    // Prepare insert data with defaults and sanitization
    const insertData = {
      categoryId: categoryId ? parseInt(categoryId) : null,
      itemName: itemName.trim(),
      itemCode: itemCode.trim(),
      quantity: quantity !== undefined ? parseInt(quantity) : 0,
      unit: unit ? unit.trim() : null,
      reorderLevel: reorderLevel ? parseInt(reorderLevel) : null,
      location: location ? location.trim() : null,
      status: status ? status.trim() : 'available',
      createdAt: new Date().toISOString(),
    };

    const newItem = await db.insert(inventoryItems)
      .values(insertData)
      .returning();

    return NextResponse.json(newItem[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    
    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { 
          error: 'Item code already exists',
          code: 'DUPLICATE_ITEM_CODE' 
        },
        { status: 400 }
      );
    }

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
    const existingRecord = await db.select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { error: 'Inventory item not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { 
      categoryId,
      itemName, 
      itemCode, 
      quantity, 
      unit, 
      reorderLevel, 
      location, 
      status 
    } = body;

    // If itemCode is being updated, check for duplicates
    if (itemCode && itemCode.trim() !== existingRecord[0].itemCode) {
      const duplicateCheck = await db.select()
        .from(inventoryItems)
        .where(eq(inventoryItems.itemCode, itemCode.trim()))
        .limit(1);

      if (duplicateCheck.length > 0) {
        return NextResponse.json(
          { 
            error: 'Item code already exists',
            code: 'DUPLICATE_ITEM_CODE' 
          },
          { status: 400 }
        );
      }
    }

    // Prepare update data with sanitization
    const updateData: Record<string, any> = {};

    if (categoryId !== undefined) {
      updateData.categoryId = categoryId ? parseInt(categoryId) : null;
    }
    if (itemName !== undefined && itemName.trim() !== '') {
      updateData.itemName = itemName.trim();
    }
    if (itemCode !== undefined && itemCode.trim() !== '') {
      updateData.itemCode = itemCode.trim();
    }
    if (quantity !== undefined) {
      updateData.quantity = parseInt(quantity);
    }
    if (unit !== undefined) {
      updateData.unit = unit ? unit.trim() : null;
    }
    if (reorderLevel !== undefined) {
      updateData.reorderLevel = reorderLevel ? parseInt(reorderLevel) : null;
    }
    if (location !== undefined) {
      updateData.location = location ? location.trim() : null;
    }
    if (status !== undefined) {
      updateData.status = status.trim();
    }

    const updated = await db.update(inventoryItems)
      .set(updateData)
      .where(eq(inventoryItems.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('PUT error:', error);

    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { 
          error: 'Item code already exists',
          code: 'DUPLICATE_ITEM_CODE' 
        },
        { status: 400 }
      );
    }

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

    // Check if record exists
    const existingRecord = await db.select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, parseInt(id)))
      .limit(1);

    if (existingRecord.length === 0) {
      return NextResponse.json(
        { error: 'Inventory item not found' },
        { status: 404 }
      );
    }

    const deleted = await db.delete(inventoryItems)
      .where(eq(inventoryItems.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Inventory item deleted successfully',
      deletedRecord: deleted[0]
    });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}