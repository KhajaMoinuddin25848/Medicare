import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bills, patients } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record retrieval
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const bill = await db
        .select()
        .from(bills)
        .where(eq(bills.id, parseInt(id)))
        .limit(1);

      if (bill.length === 0) {
        return NextResponse.json(
          { error: 'Bill not found', code: 'BILL_NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(bill[0], { status: 200 });
    }

    // List with pagination and filtering
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const billType = searchParams.get('billType');
    const paymentStatus = searchParams.get('paymentStatus');

    let query = db.select().from(bills);

    // Build filter conditions
    const conditions = [];
    if (patientId && !isNaN(parseInt(patientId))) {
      conditions.push(eq(bills.patientId, parseInt(patientId)));
    }
    if (billType) {
      conditions.push(eq(bills.billType, billType));
    }
    if (paymentStatus) {
      conditions.push(eq(bills.paymentStatus, paymentStatus));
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
    const { patientId, billType, billDate, totalAmount, discountAmount, taxAmount, netAmount } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required', code: 'MISSING_PATIENT_ID' },
        { status: 400 }
      );
    }

    if (!billDate) {
      return NextResponse.json(
        { error: 'Bill date is required', code: 'MISSING_BILL_DATE' },
        { status: 400 }
      );
    }

    if (totalAmount === undefined || totalAmount === null) {
      return NextResponse.json(
        { error: 'Total amount is required', code: 'MISSING_TOTAL_AMOUNT' },
        { status: 400 }
      );
    }

    if (netAmount === undefined || netAmount === null) {
      return NextResponse.json(
        { error: 'Net amount is required', code: 'MISSING_NET_AMOUNT' },
        { status: 400 }
      );
    }

    // Validate patientId is a valid integer
    if (isNaN(parseInt(patientId))) {
      return NextResponse.json(
        { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
        { status: 400 }
      );
    }

    // Validate patient exists
    const patient = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patient.length === 0) {
      return NextResponse.json(
        { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate amounts are numbers
    if (isNaN(parseFloat(totalAmount))) {
      return NextResponse.json(
        { error: 'Total amount must be a valid number', code: 'INVALID_TOTAL_AMOUNT' },
        { status: 400 }
      );
    }

    if (isNaN(parseFloat(netAmount))) {
      return NextResponse.json(
        { error: 'Net amount must be a valid number', code: 'INVALID_NET_AMOUNT' },
        { status: 400 }
      );
    }

    // Create bill with defaults
    const newBill = await db
      .insert(bills)
      .values({
        patientId: parseInt(patientId),
        billType: billType || null,
        billDate: billDate.trim(),
        totalAmount: parseFloat(totalAmount),
        discountAmount: discountAmount !== undefined ? parseFloat(discountAmount) : 0,
        taxAmount: taxAmount !== undefined ? parseFloat(taxAmount) : 0,
        netAmount: parseFloat(netAmount),
        paymentStatus: 'pending',
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newBill[0], { status: 201 });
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
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if bill exists
    const existingBill = await db
      .select()
      .from(bills)
      .where(eq(bills.id, parseInt(id)))
      .limit(1);

    if (existingBill.length === 0) {
      return NextResponse.json(
        { error: 'Bill not found', code: 'BILL_NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { patientId, billType, billDate, totalAmount, discountAmount, taxAmount, netAmount, paymentStatus } = body;

    // Build update object with only provided fields
    const updates: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    // Validate and add patientId if provided
    if (patientId !== undefined) {
      if (isNaN(parseInt(patientId))) {
        return NextResponse.json(
          { error: 'Patient ID must be a valid integer', code: 'INVALID_PATIENT_ID' },
          { status: 400 }
        );
      }

      // Validate patient exists
      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patient.length === 0) {
        return NextResponse.json(
          { error: 'Patient not found', code: 'PATIENT_NOT_FOUND' },
          { status: 404 }
        );
      }

      updates.patientId = parseInt(patientId);
    }

    if (billType !== undefined) {
      updates.billType = billType;
    }

    if (billDate !== undefined) {
      updates.billDate = billDate.trim();
    }

    if (totalAmount !== undefined) {
      if (isNaN(parseFloat(totalAmount))) {
        return NextResponse.json(
          { error: 'Total amount must be a valid number', code: 'INVALID_TOTAL_AMOUNT' },
          { status: 400 }
        );
      }
      updates.totalAmount = parseFloat(totalAmount);
    }

    if (discountAmount !== undefined) {
      if (isNaN(parseFloat(discountAmount))) {
        return NextResponse.json(
          { error: 'Discount amount must be a valid number', code: 'INVALID_DISCOUNT_AMOUNT' },
          { status: 400 }
        );
      }
      updates.discountAmount = parseFloat(discountAmount);
    }

    if (taxAmount !== undefined) {
      if (isNaN(parseFloat(taxAmount))) {
        return NextResponse.json(
          { error: 'Tax amount must be a valid number', code: 'INVALID_TAX_AMOUNT' },
          { status: 400 }
        );
      }
      updates.taxAmount = parseFloat(taxAmount);
    }

    if (netAmount !== undefined) {
      if (isNaN(parseFloat(netAmount))) {
        return NextResponse.json(
          { error: 'Net amount must be a valid number', code: 'INVALID_NET_AMOUNT' },
          { status: 400 }
        );
      }
      updates.netAmount = parseFloat(netAmount);
    }

    if (paymentStatus !== undefined) {
      updates.paymentStatus = paymentStatus.trim();
    }

    const updatedBill = await db
      .update(bills)
      .set(updates)
      .where(eq(bills.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedBill[0], { status: 200 });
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
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if bill exists
    const existingBill = await db
      .select()
      .from(bills)
      .where(eq(bills.id, parseInt(id)))
      .limit(1);

    if (existingBill.length === 0) {
      return NextResponse.json(
        { error: 'Bill not found', code: 'BILL_NOT_FOUND' },
        { status: 404 }
      );
    }

    const deletedBill = await db
      .delete(bills)
      .where(eq(bills.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Bill deleted successfully',
        bill: deletedBill[0],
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