import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { billItems, bills } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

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

      const record = await db.select()
        .from(billItems)
        .where(eq(billItems.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ 
          error: 'Bill item not found',
          code: 'RECORD_NOT_FOUND'
        }, { status: 404 });
      }

      return NextResponse.json(record[0]);
    }

    // List with pagination and filtering
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const billId = searchParams.get('billId');
    const itemType = searchParams.get('itemType');

    let query = db.select().from(billItems);

    // Apply filters
    const filters = [];
    if (billId) {
      if (isNaN(parseInt(billId))) {
        return NextResponse.json({ 
          error: "Valid billId is required",
          code: "INVALID_BILL_ID" 
        }, { status: 400 });
      }
      filters.push(eq(billItems.billId, parseInt(billId)));
    }
    if (itemType) {
      filters.push(eq(billItems.itemType, itemType));
    }

    if (filters.length > 0) {
      query = query.where(and(...filters));
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results);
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
    const { billId, itemType, itemName, quantity, unitPrice, amount } = body;

    // Validate required fields
    if (!billId) {
      return NextResponse.json({ 
        error: "billId is required",
        code: "MISSING_BILL_ID" 
      }, { status: 400 });
    }

    if (!itemType) {
      return NextResponse.json({ 
        error: "itemType is required",
        code: "MISSING_ITEM_TYPE" 
      }, { status: 400 });
    }

    const validItemTypes = ['consultation', 'procedure', 'medication', 'test', 'bed'];
    if (!validItemTypes.includes(itemType)) {
      return NextResponse.json({ 
        error: `itemType must be one of: ${validItemTypes.join(', ')}`,
        code: "INVALID_ITEM_TYPE" 
      }, { status: 400 });
    }

    if (!itemName || typeof itemName !== 'string' || itemName.trim() === '') {
      return NextResponse.json({ 
        error: "itemName is required and must be a non-empty string",
        code: "MISSING_ITEM_NAME" 
      }, { status: 400 });
    }

    if (quantity === undefined || quantity === null) {
      return NextResponse.json({ 
        error: "quantity is required",
        code: "MISSING_QUANTITY" 
      }, { status: 400 });
    }

    if (typeof quantity !== 'number' || quantity <= 0) {
      return NextResponse.json({ 
        error: "quantity must be a positive number",
        code: "INVALID_QUANTITY" 
      }, { status: 400 });
    }

    if (unitPrice === undefined || unitPrice === null) {
      return NextResponse.json({ 
        error: "unitPrice is required",
        code: "MISSING_UNIT_PRICE" 
      }, { status: 400 });
    }

    if (typeof unitPrice !== 'number' || unitPrice < 0) {
      return NextResponse.json({ 
        error: "unitPrice must be a non-negative number",
        code: "INVALID_UNIT_PRICE" 
      }, { status: 400 });
    }

    if (amount === undefined || amount === null) {
      return NextResponse.json({ 
        error: "amount is required",
        code: "MISSING_AMOUNT" 
      }, { status: 400 });
    }

    if (typeof amount !== 'number' || amount < 0) {
      return NextResponse.json({ 
        error: "amount must be a non-negative number",
        code: "INVALID_AMOUNT" 
      }, { status: 400 });
    }

    // Validate billId exists
    const billExists = await db.select()
      .from(bills)
      .where(eq(bills.id, parseInt(billId)))
      .limit(1);

    if (billExists.length === 0) {
      return NextResponse.json({ 
        error: "Bill with the specified billId does not exist",
        code: "BILL_NOT_FOUND" 
      }, { status: 400 });
    }

    // Create new bill item
    const newBillItem = await db.insert(billItems)
      .values({
        billId: parseInt(billId),
        itemType: itemType.trim(),
        itemName: itemName.trim(),
        quantity: parseInt(quantity),
        unitPrice: parseFloat(unitPrice),
        amount: parseFloat(amount),
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newBillItem[0], { status: 201 });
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
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(billItems)
      .where(eq(billItems.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Bill item not found',
        code: 'RECORD_NOT_FOUND'
      }, { status: 404 });
    }

    const body = await request.json();
    const updates: Record<string, any> = {};

    // Validate and prepare updates
    if (body.billId !== undefined) {
      if (isNaN(parseInt(body.billId))) {
        return NextResponse.json({ 
          error: "billId must be a valid integer",
          code: "INVALID_BILL_ID" 
        }, { status: 400 });
      }

      // Validate billId exists
      const billExists = await db.select()
        .from(bills)
        .where(eq(bills.id, parseInt(body.billId)))
        .limit(1);

      if (billExists.length === 0) {
        return NextResponse.json({ 
          error: "Bill with the specified billId does not exist",
          code: "BILL_NOT_FOUND" 
        }, { status: 400 });
      }

      updates.billId = parseInt(body.billId);
    }

    if (body.itemType !== undefined) {
      const validItemTypes = ['consultation', 'procedure', 'medication', 'test', 'bed'];
      if (!validItemTypes.includes(body.itemType)) {
        return NextResponse.json({ 
          error: `itemType must be one of: ${validItemTypes.join(', ')}`,
          code: "INVALID_ITEM_TYPE" 
        }, { status: 400 });
      }
      updates.itemType = body.itemType.trim();
    }

    if (body.itemName !== undefined) {
      if (typeof body.itemName !== 'string' || body.itemName.trim() === '') {
        return NextResponse.json({ 
          error: "itemName must be a non-empty string",
          code: "INVALID_ITEM_NAME" 
        }, { status: 400 });
      }
      updates.itemName = body.itemName.trim();
    }

    if (body.quantity !== undefined) {
      if (typeof body.quantity !== 'number' || body.quantity <= 0) {
        return NextResponse.json({ 
          error: "quantity must be a positive number",
          code: "INVALID_QUANTITY" 
        }, { status: 400 });
      }
      updates.quantity = parseInt(body.quantity);
    }

    if (body.unitPrice !== undefined) {
      if (typeof body.unitPrice !== 'number' || body.unitPrice < 0) {
        return NextResponse.json({ 
          error: "unitPrice must be a non-negative number",
          code: "INVALID_UNIT_PRICE" 
        }, { status: 400 });
      }
      updates.unitPrice = parseFloat(body.unitPrice);
    }

    if (body.amount !== undefined) {
      if (typeof body.amount !== 'number' || body.amount < 0) {
        return NextResponse.json({ 
          error: "amount must be a non-negative number",
          code: "INVALID_AMOUNT" 
        }, { status: 400 });
      }
      updates.amount = parseFloat(body.amount);
    }

    // Update the record
    const updated = await db.update(billItems)
      .set(updates)
      .where(eq(billItems.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0]);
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
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(billItems)
      .where(eq(billItems.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Bill item not found',
        code: 'RECORD_NOT_FOUND'
      }, { status: 404 });
    }

    // Delete the record
    const deleted = await db.delete(billItems)
      .where(eq(billItems.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Bill item deleted successfully',
      deletedRecord: deleted[0]
    });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}