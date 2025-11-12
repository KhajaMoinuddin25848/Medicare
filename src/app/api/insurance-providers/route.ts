import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { insuranceProviders } from '@/db/schema';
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

      const provider = await db.select()
        .from(insuranceProviders)
        .where(eq(insuranceProviders.id, parseInt(id)))
        .limit(1);

      if (provider.length === 0) {
        return NextResponse.json({ 
          error: 'Insurance provider not found',
          code: "PROVIDER_NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(provider[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const providerType = searchParams.get('providerType');

    let query = db.select().from(insuranceProviders);

    // Build where conditions
    const conditions = [];

    if (search) {
      conditions.push(like(insuranceProviders.providerName, `%${search}%`));
    }

    if (status) {
      conditions.push(eq(insuranceProviders.status, status));
    }

    if (providerType) {
      conditions.push(eq(insuranceProviders.providerType, providerType));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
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
    const { 
      providerName, 
      providerType, 
      contactPerson, 
      contactEmail, 
      contactPhone, 
      coverageDetails 
    } = body;

    // Validate required fields
    if (!providerName || providerName.trim() === '') {
      return NextResponse.json({ 
        error: "Provider name is required",
        code: "MISSING_PROVIDER_NAME" 
      }, { status: 400 });
    }

    // Sanitize and prepare data
    const insertData = {
      providerName: providerName.trim(),
      providerType: providerType?.trim() || null,
      contactPerson: contactPerson?.trim() || null,
      contactEmail: contactEmail?.trim().toLowerCase() || null,
      contactPhone: contactPhone?.trim() || null,
      coverageDetails: coverageDetails?.trim() || null,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    const newProvider = await db.insert(insuranceProviders)
      .values(insertData)
      .returning();

    return NextResponse.json(newProvider[0], { status: 201 });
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
      .from(insuranceProviders)
      .where(eq(insuranceProviders.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance provider not found',
        code: "PROVIDER_NOT_FOUND" 
      }, { status: 404 });
    }

    const body = await request.json();
    const { 
      providerName, 
      providerType, 
      contactPerson, 
      contactEmail, 
      contactPhone, 
      coverageDetails,
      status
    } = body;

    // Build update object with only provided fields
    const updates: any = {};

    if (providerName !== undefined) {
      if (providerName.trim() === '') {
        return NextResponse.json({ 
          error: "Provider name cannot be empty",
          code: "INVALID_PROVIDER_NAME" 
        }, { status: 400 });
      }
      updates.providerName = providerName.trim();
    }

    if (providerType !== undefined) {
      updates.providerType = providerType?.trim() || null;
    }

    if (contactPerson !== undefined) {
      updates.contactPerson = contactPerson?.trim() || null;
    }

    if (contactEmail !== undefined) {
      updates.contactEmail = contactEmail?.trim().toLowerCase() || null;
    }

    if (contactPhone !== undefined) {
      updates.contactPhone = contactPhone?.trim() || null;
    }

    if (coverageDetails !== undefined) {
      updates.coverageDetails = coverageDetails?.trim() || null;
    }

    if (status !== undefined) {
      updates.status = status;
    }

    const updated = await db.update(insuranceProviders)
      .set(updates)
      .where(eq(insuranceProviders.id, parseInt(id)))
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
      .from(insuranceProviders)
      .where(eq(insuranceProviders.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Insurance provider not found',
        code: "PROVIDER_NOT_FOUND" 
      }, { status: 404 });
    }

    const deleted = await db.delete(insuranceProviders)
      .where(eq(insuranceProviders.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Insurance provider deleted successfully',
      provider: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}