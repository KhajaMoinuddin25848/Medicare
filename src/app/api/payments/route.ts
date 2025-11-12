import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { payments, bills } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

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

      const payment = await db.select()
        .from(payments)
        .where(eq(payments.id, parseInt(id)))
        .limit(1);

      if (payment.length === 0) {
        return NextResponse.json(
          { 
            error: 'Payment not found',
            code: 'PAYMENT_NOT_FOUND' 
          },
          { status: 404 }
        );
      }

      return NextResponse.json(payment[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const billId = searchParams.get('billId');
    const paymentMethod = searchParams.get('paymentMethod');
    const status = searchParams.get('status');

    let query = db.select().from(payments);

    // Build filter conditions
    const conditions = [];
    if (billId) {
      conditions.push(eq(payments.billId, parseInt(billId)));
    }
    if (paymentMethod) {
      conditions.push(eq(payments.paymentMethod, paymentMethod));
    }
    if (status) {
      conditions.push(eq(payments.status, status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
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
    const { billId, paymentDate, paymentMethod, amount, transactionId, status } = body;

    // Validate required fields
    if (!billId) {
      return NextResponse.json(
        { 
          error: 'Bill ID is required',
          code: 'MISSING_BILL_ID' 
        },
        { status: 400 }
      );
    }

    if (!paymentDate) {
      return NextResponse.json(
        { 
          error: 'Payment date is required',
          code: 'MISSING_PAYMENT_DATE' 
        },
        { status: 400 }
      );
    }

    if (!paymentMethod) {
      return NextResponse.json(
        { 
          error: 'Payment method is required',
          code: 'MISSING_PAYMENT_METHOD' 
        },
        { status: 400 }
      );
    }

    // Validate payment method
    const validMethods = ['cash', 'card', 'insurance', 'online'];
    if (!validMethods.includes(paymentMethod.toLowerCase())) {
      return NextResponse.json(
        { 
          error: 'Payment method must be one of: cash, card, insurance, online',
          code: 'INVALID_PAYMENT_METHOD' 
        },
        { status: 400 }
      );
    }

    if (amount === undefined || amount === null) {
      return NextResponse.json(
        { 
          error: 'Amount is required',
          code: 'MISSING_AMOUNT' 
        },
        { status: 400 }
      );
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { 
          error: 'Amount must be a positive number',
          code: 'INVALID_AMOUNT' 
        },
        { status: 400 }
      );
    }

    // Verify billId exists
    const billExists = await db.select()
      .from(bills)
      .where(eq(bills.id, parseInt(billId)))
      .limit(1);

    if (billExists.length === 0) {
      return NextResponse.json(
        { 
          error: 'Bill not found',
          code: 'BILL_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Create new payment
    const newPayment = await db.insert(payments)
      .values({
        billId: parseInt(billId),
        paymentDate: paymentDate.trim(),
        paymentMethod: paymentMethod.toLowerCase().trim(),
        amount: parseFloat(amount),
        transactionId: transactionId ? transactionId.trim() : null,
        status: status ? status.toLowerCase().trim() : 'pending',
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newPayment[0], { status: 201 });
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

    // Check if payment exists
    const existingPayment = await db.select()
      .from(payments)
      .where(eq(payments.id, parseInt(id)))
      .limit(1);

    if (existingPayment.length === 0) {
      return NextResponse.json(
        { 
          error: 'Payment not found',
          code: 'PAYMENT_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { billId, paymentDate, paymentMethod, amount, transactionId, status } = body;

    // Validate payment method if provided
    if (paymentMethod) {
      const validMethods = ['cash', 'card', 'insurance', 'online'];
      if (!validMethods.includes(paymentMethod.toLowerCase())) {
        return NextResponse.json(
          { 
            error: 'Payment method must be one of: cash, card, insurance, online',
            code: 'INVALID_PAYMENT_METHOD' 
          },
          { status: 400 }
        );
      }
    }

    // Validate amount if provided
    if (amount !== undefined && amount !== null) {
      if (typeof amount !== 'number' || amount <= 0) {
        return NextResponse.json(
          { 
            error: 'Amount must be a positive number',
            code: 'INVALID_AMOUNT' 
          },
          { status: 400 }
        );
      }
    }

    // Verify billId exists if provided
    if (billId) {
      const billExists = await db.select()
        .from(bills)
        .where(eq(bills.id, parseInt(billId)))
        .limit(1);

      if (billExists.length === 0) {
        return NextResponse.json(
          { 
            error: 'Bill not found',
            code: 'BILL_NOT_FOUND' 
          },
          { status: 404 }
        );
      }
    }

    // Build update object
    const updates: any = {};
    
    if (billId !== undefined) updates.billId = parseInt(billId);
    if (paymentDate !== undefined) updates.paymentDate = paymentDate.trim();
    if (paymentMethod !== undefined) updates.paymentMethod = paymentMethod.toLowerCase().trim();
    if (amount !== undefined) updates.amount = parseFloat(amount);
    if (transactionId !== undefined) updates.transactionId = transactionId ? transactionId.trim() : null;
    if (status !== undefined) updates.status = status.toLowerCase().trim();

    // Update payment
    const updatedPayment = await db.update(payments)
      .set(updates)
      .where(eq(payments.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedPayment[0], { status: 200 });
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

    // Check if payment exists
    const existingPayment = await db.select()
      .from(payments)
      .where(eq(payments.id, parseInt(id)))
      .limit(1);

    if (existingPayment.length === 0) {
      return NextResponse.json(
        { 
          error: 'Payment not found',
          code: 'PAYMENT_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Delete payment
    const deletedPayment = await db.delete(payments)
      .where(eq(payments.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      { 
        message: 'Payment deleted successfully',
        payment: deletedPayment[0]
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