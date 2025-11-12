import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { insuranceClaims, patients, insuranceProviders, bills } from '@/db/schema';
import { eq, and, like, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record retrieval by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const claim = await db.select()
        .from(insuranceClaims)
        .where(eq(insuranceClaims.id, parseInt(id)))
        .limit(1);

      if (claim.length === 0) {
        return NextResponse.json({ 
          error: 'Insurance claim not found',
          code: "CLAIM_NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(claim[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const patientId = searchParams.get('patientId');
    const providerId = searchParams.get('providerId');
    const billId = searchParams.get('billId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = db.select().from(insuranceClaims);

    // Build filter conditions
    const conditions = [];

    if (patientId) {
      conditions.push(eq(insuranceClaims.patientId, parseInt(patientId)));
    }

    if (providerId) {
      conditions.push(eq(insuranceClaims.providerId, parseInt(providerId)));
    }

    if (billId) {
      conditions.push(eq(insuranceClaims.billId, parseInt(billId)));
    }

    if (status) {
      conditions.push(eq(insuranceClaims.status, status));
    }

    if (search) {
      conditions.push(
        or(
          like(insuranceClaims.claimNumber, `%${search}%`),
          like(insuranceClaims.status, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(insuranceClaims.createdAt))
      .limit(limit)
      .offset(offset);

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
    const { 
      patientId, 
      providerId, 
      billId,
      claimNumber, 
      claimDate, 
      claimAmount,
      approvedAmount,
      status,
      documents
    } = body;

    // Validate required fields
    if (!patientId) {
      return NextResponse.json({ 
        error: "Patient ID is required",
        code: "MISSING_PATIENT_ID" 
      }, { status: 400 });
    }

    if (!providerId) {
      return NextResponse.json({ 
        error: "Provider ID is required",
        code: "MISSING_PROVIDER_ID" 
      }, { status: 400 });
    }

    if (!claimNumber || claimNumber.trim() === '') {
      return NextResponse.json({ 
        error: "Claim number is required",
        code: "MISSING_CLAIM_NUMBER" 
      }, { status: 400 });
    }

    if (!claimDate) {
      return NextResponse.json({ 
        error: "Claim date is required",
        code: "MISSING_CLAIM_DATE" 
      }, { status: 400 });
    }

    if (claimAmount === undefined || claimAmount === null) {
      return NextResponse.json({ 
        error: "Claim amount is required",
        code: "MISSING_CLAIM_AMOUNT" 
      }, { status: 400 });
    }

    if (typeof claimAmount !== 'number' || claimAmount < 0) {
      return NextResponse.json({ 
        error: "Claim amount must be a positive number",
        code: "INVALID_CLAIM_AMOUNT" 
      }, { status: 400 });
    }

    // Validate patientId exists
    const patientExists = await db.select({ id: patients.id })
      .from(patients)
      .where(eq(patients.id, parseInt(patientId)))
      .limit(1);

    if (patientExists.length === 0) {
      return NextResponse.json({ 
        error: "Patient not found",
        code: "PATIENT_NOT_FOUND" 
      }, { status: 400 });
    }

    // Validate providerId exists
    const providerExists = await db.select({ id: insuranceProviders.id })
      .from(insuranceProviders)
      .where(eq(insuranceProviders.id, parseInt(providerId)))
      .limit(1);

    if (providerExists.length === 0) {
      return NextResponse.json({ 
        error: "Insurance provider not found",
        code: "PROVIDER_NOT_FOUND" 
      }, { status: 400 });
    }

    // Validate billId if provided
    if (billId) {
      const billExists = await db.select({ id: bills.id })
        .from(bills)
        .where(eq(bills.id, parseInt(billId)))
        .limit(1);

      if (billExists.length === 0) {
        return NextResponse.json({ 
          error: "Bill not found",
          code: "BILL_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate approvedAmount if provided
    if (approvedAmount !== undefined && approvedAmount !== null) {
      if (typeof approvedAmount !== 'number' || approvedAmount < 0) {
        return NextResponse.json({ 
          error: "Approved amount must be a positive number",
          code: "INVALID_APPROVED_AMOUNT" 
        }, { status: 400 });
      }
    }

    // Create insurance claim
    const newClaim = await db.insert(insuranceClaims)
      .values({
        patientId: parseInt(patientId),
        providerId: parseInt(providerId),
        billId: billId ? parseInt(billId) : null,
        claimNumber: claimNumber.trim(),
        claimDate,
        claimAmount,
        approvedAmount: approvedAmount || null,
        status: status || 'draft',
        documents: documents ? JSON.stringify(documents) : null,
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newClaim[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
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

    const body = await request.json();
    const { 
      patientId, 
      providerId, 
      billId,
      claimNumber, 
      claimDate, 
      claimAmount,
      approvedAmount,
      status,
      documents
    } = body;

    // Check if record exists
    const existingClaim = await db.select()
      .from(insuranceClaims)
      .where(eq(insuranceClaims.id, parseInt(id)))
      .limit(1);

    if (existingClaim.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance claim not found',
        code: "CLAIM_NOT_FOUND" 
      }, { status: 404 });
    }

    // Validate patientId if provided
    if (patientId) {
      const patientExists = await db.select({ id: patients.id })
        .from(patients)
        .where(eq(patients.id, parseInt(patientId)))
        .limit(1);

      if (patientExists.length === 0) {
        return NextResponse.json({ 
          error: "Patient not found",
          code: "PATIENT_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate providerId if provided
    if (providerId) {
      const providerExists = await db.select({ id: insuranceProviders.id })
        .from(insuranceProviders)
        .where(eq(insuranceProviders.id, parseInt(providerId)))
        .limit(1);

      if (providerExists.length === 0) {
        return NextResponse.json({ 
          error: "Insurance provider not found",
          code: "PROVIDER_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate billId if provided
    if (billId) {
      const billExists = await db.select({ id: bills.id })
        .from(bills)
        .where(eq(bills.id, parseInt(billId)))
        .limit(1);

      if (billExists.length === 0) {
        return NextResponse.json({ 
          error: "Bill not found",
          code: "BILL_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate claimAmount if provided
    if (claimAmount !== undefined && claimAmount !== null) {
      if (typeof claimAmount !== 'number' || claimAmount < 0) {
        return NextResponse.json({ 
          error: "Claim amount must be a positive number",
          code: "INVALID_CLAIM_AMOUNT" 
        }, { status: 400 });
      }
    }

    // Validate approvedAmount if provided
    if (approvedAmount !== undefined && approvedAmount !== null) {
      if (typeof approvedAmount !== 'number' || approvedAmount < 0) {
        return NextResponse.json({ 
          error: "Approved amount must be a positive number",
          code: "INVALID_APPROVED_AMOUNT" 
        }, { status: 400 });
      }
    }

    // Validate claimNumber if provided
    if (claimNumber !== undefined && (claimNumber === null || claimNumber.trim() === '')) {
      return NextResponse.json({ 
        error: "Claim number cannot be empty",
        code: "INVALID_CLAIM_NUMBER" 
      }, { status: 400 });
    }

    // Build update object
    const updateData: any = {};

    if (patientId !== undefined) updateData.patientId = parseInt(patientId);
    if (providerId !== undefined) updateData.providerId = parseInt(providerId);
    if (billId !== undefined) updateData.billId = billId ? parseInt(billId) : null;
    if (claimNumber !== undefined) updateData.claimNumber = claimNumber.trim();
    if (claimDate !== undefined) updateData.claimDate = claimDate;
    if (claimAmount !== undefined) updateData.claimAmount = claimAmount;
    if (approvedAmount !== undefined) updateData.approvedAmount = approvedAmount || null;
    if (status !== undefined) updateData.status = status;
    if (documents !== undefined) updateData.documents = documents ? JSON.stringify(documents) : null;

    // Update the claim
    const updated = await db.update(insuranceClaims)
      .set(updateData)
      .where(eq(insuranceClaims.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance claim not found',
        code: "CLAIM_NOT_FOUND" 
      }, { status: 404 });
    }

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
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existingClaim = await db.select()
      .from(insuranceClaims)
      .where(eq(insuranceClaims.id, parseInt(id)))
      .limit(1);

    if (existingClaim.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance claim not found',
        code: "CLAIM_NOT_FOUND" 
      }, { status: 404 });
    }

    // Delete the claim
    const deleted = await db.delete(insuranceClaims)
      .where(eq(insuranceClaims.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance claim not found',
        code: "CLAIM_NOT_FOUND" 
      }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Insurance claim deleted successfully',
      deletedClaim: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}