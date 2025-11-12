import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { purchaseOrders, vendors } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record retrieval
    if (id) {
      if (isNaN(parseInt(id))) {
        return NextResponse.json(
          { 
            error: 'Valid ID is required',
            code: 'INVALID_ID' 
          },
          { status: 400 }
        );
      }

      const record = await db.select()
        .from(purchaseOrders)
        .where(eq(purchaseOrders.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { 
            error: 'Purchase order not found',
            code: 'NOT_FOUND' 
          },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filtering
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const vendorId = searchParams.get('vendorId');
    const status = searchParams.get('status');

    let query = db.select().from(purchaseOrders);

    // Build filter conditions
    const conditions = [];
    if (vendorId) {
      const vendorIdInt = parseInt(vendorId);
      if (!isNaN(vendorIdInt)) {
        conditions.push(eq(purchaseOrders.vendorId, vendorIdInt));
      }
    }
    if (status) {
      conditions.push(eq(purchaseOrders.status, status));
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
    const { vendorId, orderDate, expectedDeliveryDate, totalAmount, status } = body;

    // Validate required fields
    if (!vendorId) {
      return NextResponse.json(
        { 
          error: 'Vendor ID is required',
          code: 'MISSING_VENDOR_ID' 
        },
        { status: 400 }
      );
    }

    if (!orderDate) {
      return NextResponse.json(
        { 
          error: 'Order date is required',
          code: 'MISSING_ORDER_DATE' 
        },
        { status: 400 }
      );
    }

    if (totalAmount === undefined || totalAmount === null) {
      return NextResponse.json(
        { 
          error: 'Total amount is required',
          code: 'MISSING_TOTAL_AMOUNT' 
        },
        { status: 400 }
      );
    }

    // Validate vendorId is a valid integer
    const vendorIdInt = parseInt(vendorId);
    if (isNaN(vendorIdInt)) {
      return NextResponse.json(
        { 
          error: 'Valid vendor ID is required',
          code: 'INVALID_VENDOR_ID' 
        },
        { status: 400 }
      );
    }

    // Validate totalAmount is a valid number
    const totalAmountFloat = parseFloat(totalAmount);
    if (isNaN(totalAmountFloat)) {
      return NextResponse.json(
        { 
          error: 'Valid total amount is required',
          code: 'INVALID_TOTAL_AMOUNT' 
        },
        { status: 400 }
      );
    }

    // Verify vendor exists
    const vendorExists = await db.select()
      .from(vendors)
      .where(eq(vendors.id, vendorIdInt))
      .limit(1);

    if (vendorExists.length === 0) {
      return NextResponse.json(
        { 
          error: 'Vendor not found',
          code: 'VENDOR_NOT_FOUND' 
        },
        { status: 400 }
      );
    }

    // Prepare insert data
    const insertData = {
      vendorId: vendorIdInt,
      orderDate: orderDate.trim(),
      expectedDeliveryDate: expectedDeliveryDate ? expectedDeliveryDate.trim() : null,
      totalAmount: totalAmountFloat,
      status: status ? status.trim() : 'draft',
      createdAt: new Date().toISOString(),
    };

    const newRecord = await db.insert(purchaseOrders)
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
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        },
        { status: 400 }
      );
    }

    const idInt = parseInt(id);

    // Check if record exists
    const existing = await db.select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, idInt))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { 
          error: 'Purchase order not found',
          code: 'NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { vendorId, orderDate, expectedDeliveryDate, totalAmount, status } = body;

    // Build update object with only provided fields
    const updates: Record<string, any> = {};

    if (vendorId !== undefined) {
      const vendorIdInt = parseInt(vendorId);
      if (isNaN(vendorIdInt)) {
        return NextResponse.json(
          { 
            error: 'Valid vendor ID is required',
            code: 'INVALID_VENDOR_ID' 
          },
          { status: 400 }
        );
      }

      // Verify vendor exists
      const vendorExists = await db.select()
        .from(vendors)
        .where(eq(vendors.id, vendorIdInt))
        .limit(1);

      if (vendorExists.length === 0) {
        return NextResponse.json(
          { 
            error: 'Vendor not found',
            code: 'VENDOR_NOT_FOUND' 
          },
          { status: 400 }
        );
      }

      updates.vendorId = vendorIdInt;
    }

    if (orderDate !== undefined) {
      updates.orderDate = orderDate.trim();
    }

    if (expectedDeliveryDate !== undefined) {
      updates.expectedDeliveryDate = expectedDeliveryDate ? expectedDeliveryDate.trim() : null;
    }

    if (totalAmount !== undefined) {
      const totalAmountFloat = parseFloat(totalAmount);
      if (isNaN(totalAmountFloat)) {
        return NextResponse.json(
          { 
            error: 'Valid total amount is required',
            code: 'INVALID_TOTAL_AMOUNT' 
          },
          { status: 400 }
        );
      }
      updates.totalAmount = totalAmountFloat;
    }

    if (status !== undefined) {
      updates.status = status.trim();
    }

    const updated = await db.update(purchaseOrders)
      .set(updates)
      .where(eq(purchaseOrders.id, idInt))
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

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        },
        { status: 400 }
      );
    }

    const idInt = parseInt(id);

    // Check if record exists
    const existing = await db.select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, idInt))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { 
          error: 'Purchase order not found',
          code: 'NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const deleted = await db.delete(purchaseOrders)
      .where(eq(purchaseOrders.id, idInt))
      .returning();

    return NextResponse.json(
      { 
        message: 'Purchase order deleted successfully',
        data: deleted[0] 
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