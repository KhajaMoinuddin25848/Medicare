import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { vendors } from '@/db/schema';
import { eq, like, and, or } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const vendor = await db
        .select()
        .from(vendors)
        .where(eq(vendors.id, parseInt(id)))
        .limit(1);

      if (vendor.length === 0) {
        return NextResponse.json(
          { error: 'Vendor not found', code: 'VENDOR_NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(vendor[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const vendorType = searchParams.get('vendorType');

    let query = db.select().from(vendors);

    // Build conditions
    const conditions = [];

    if (search) {
      conditions.push(like(vendors.vendorName, `%${search}%`));
    }

    if (status) {
      conditions.push(eq(vendors.status, status));
    }

    if (vendorType) {
      conditions.push(eq(vendors.vendorType, vendorType));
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
    const {
      vendorName,
      contactPerson,
      contactEmail,
      contactPhone,
      address,
      vendorType,
      status: requestStatus,
    } = body;

    // Validation: vendorName is required
    if (!vendorName || vendorName.trim() === '') {
      return NextResponse.json(
        {
          error: 'Vendor name is required',
          code: 'VENDOR_NAME_REQUIRED',
        },
        { status: 400 }
      );
    }

    // Sanitize and prepare data
    const newVendorData = {
      vendorName: vendorName.trim(),
      contactPerson: contactPerson?.trim() || null,
      contactEmail: contactEmail?.trim().toLowerCase() || null,
      contactPhone: contactPhone?.trim() || null,
      address: address?.trim() || null,
      vendorType: vendorType?.trim() || null,
      status: requestStatus?.trim() || 'active',
      createdAt: new Date().toISOString(),
    };

    const newVendor = await db.insert(vendors).values(newVendorData).returning();

    return NextResponse.json(newVendor[0], { status: 201 });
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
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if vendor exists
    const existingVendor = await db
      .select()
      .from(vendors)
      .where(eq(vendors.id, parseInt(id)))
      .limit(1);

    if (existingVendor.length === 0) {
      return NextResponse.json(
        { error: 'Vendor not found', code: 'VENDOR_NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      vendorName,
      contactPerson,
      contactEmail,
      contactPhone,
      address,
      vendorType,
      status: requestStatus,
    } = body;

    // Validate vendorName if provided
    if (vendorName !== undefined && vendorName.trim() === '') {
      return NextResponse.json(
        {
          error: 'Vendor name cannot be empty',
          code: 'VENDOR_NAME_EMPTY',
        },
        { status: 400 }
      );
    }

    // Build update object with only provided fields
    const updateData: any = {};

    if (vendorName !== undefined) updateData.vendorName = vendorName.trim();
    if (contactPerson !== undefined)
      updateData.contactPerson = contactPerson?.trim() || null;
    if (contactEmail !== undefined)
      updateData.contactEmail = contactEmail?.trim().toLowerCase() || null;
    if (contactPhone !== undefined)
      updateData.contactPhone = contactPhone?.trim() || null;
    if (address !== undefined) updateData.address = address?.trim() || null;
    if (vendorType !== undefined)
      updateData.vendorType = vendorType?.trim() || null;
    if (requestStatus !== undefined)
      updateData.status = requestStatus?.trim() || 'active';

    const updatedVendor = await db
      .update(vendors)
      .set(updateData)
      .where(eq(vendors.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedVendor[0], { status: 200 });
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
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if vendor exists before deleting
    const existingVendor = await db
      .select()
      .from(vendors)
      .where(eq(vendors.id, parseInt(id)))
      .limit(1);

    if (existingVendor.length === 0) {
      return NextResponse.json(
        { error: 'Vendor not found', code: 'VENDOR_NOT_FOUND' },
        { status: 404 }
      );
    }

    const deletedVendor = await db
      .delete(vendors)
      .where(eq(vendors.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Vendor deleted successfully',
        vendor: deletedVendor[0],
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