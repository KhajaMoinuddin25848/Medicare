import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { doctors } from '@/db/schema';
import { eq, like, or, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single doctor by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const doctor = await db
        .select()
        .from(doctors)
        .where(eq(doctors.id, parseInt(id)))
        .limit(1);

      if (doctor.length === 0) {
        return NextResponse.json(
          { error: 'Doctor not found', code: 'DOCTOR_NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(doctor[0], { status: 200 });
    }

    // List doctors with pagination, search, and filtering
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const departmentId = searchParams.get('department_id');

    let query = db.select().from(doctors);

    const conditions = [];

    // Search by firstName, lastName, or specialization
    if (search) {
      conditions.push(
        or(
          like(doctors.firstName, `%${search}%`),
          like(doctors.lastName, `%${search}%`),
          like(doctors.specialization, `%${search}%`)
        )
      );
    }

    // Filter by department
    if (departmentId && !isNaN(parseInt(departmentId))) {
      conditions.push(eq(doctors.departmentId, parseInt(departmentId)));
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

    // Validate required fields
    const requiredFields = [
      'firstName',
      'lastName',
      'email',
      'phone',
      'specialization',
      'licenseNumber',
    ];

    for (const field of requiredFields) {
      if (!body[field] || (typeof body[field] === 'string' && body[field].trim() === '')) {
        return NextResponse.json(
          {
            error: `${field} is required and cannot be empty`,
            code: 'MISSING_REQUIRED_FIELD',
          },
          { status: 400 }
        );
      }
    }

    // Sanitize inputs
    const sanitizedData = {
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email: body.email.trim().toLowerCase(),
      phone: body.phone.trim(),
      specialization: body.specialization.trim(),
      licenseNumber: body.licenseNumber.trim(),
      departmentId: body.departmentId || null,
      yearsOfExperience: body.yearsOfExperience || null,
      availabilityStatus: body.availabilityStatus || 'available',
      profileImage: body.profileImage || null,
      createdAt: new Date().toISOString(),
    };

    // Insert new doctor
    const newDoctor = await db.insert(doctors).values(sanitizedData).returning();

    return NextResponse.json(newDoctor[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    
    // Handle unique constraint violations
    if ((error as Error).message.includes('UNIQUE')) {
      return NextResponse.json(
        {
          error: 'Email or license number already exists',
          code: 'DUPLICATE_ENTRY',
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if doctor exists
    const existingDoctor = await db
      .select()
      .from(doctors)
      .where(eq(doctors.id, parseInt(id)))
      .limit(1);

    if (existingDoctor.length === 0) {
      return NextResponse.json(
        { error: 'Doctor not found', code: 'DOCTOR_NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();

    // Build update object with only provided fields
    const updates: any = {};

    if (body.firstName !== undefined) {
      if (typeof body.firstName === 'string' && body.firstName.trim() === '') {
        return NextResponse.json(
          { error: 'firstName cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.firstName = body.firstName.trim();
    }

    if (body.lastName !== undefined) {
      if (typeof body.lastName === 'string' && body.lastName.trim() === '') {
        return NextResponse.json(
          { error: 'lastName cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.lastName = body.lastName.trim();
    }

    if (body.email !== undefined) {
      if (typeof body.email === 'string' && body.email.trim() === '') {
        return NextResponse.json(
          { error: 'email cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.email = body.email.trim().toLowerCase();
    }

    if (body.phone !== undefined) {
      if (typeof body.phone === 'string' && body.phone.trim() === '') {
        return NextResponse.json(
          { error: 'phone cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.phone = body.phone.trim();
    }

    if (body.specialization !== undefined) {
      if (typeof body.specialization === 'string' && body.specialization.trim() === '') {
        return NextResponse.json(
          { error: 'specialization cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.specialization = body.specialization.trim();
    }

    if (body.licenseNumber !== undefined) {
      if (typeof body.licenseNumber === 'string' && body.licenseNumber.trim() === '') {
        return NextResponse.json(
          { error: 'licenseNumber cannot be empty', code: 'INVALID_FIELD' },
          { status: 400 }
        );
      }
      updates.licenseNumber = body.licenseNumber.trim();
    }

    if (body.departmentId !== undefined) {
      updates.departmentId = body.departmentId;
    }

    if (body.yearsOfExperience !== undefined) {
      updates.yearsOfExperience = body.yearsOfExperience;
    }

    if (body.availabilityStatus !== undefined) {
      updates.availabilityStatus = body.availabilityStatus;
    }

    if (body.profileImage !== undefined) {
      updates.profileImage = body.profileImage;
    }

    // If no fields to update, return current doctor
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(existingDoctor[0], { status: 200 });
    }

    // Update doctor
    const updated = await db
      .update(doctors)
      .set(updates)
      .where(eq(doctors.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);

    // Handle unique constraint violations
    if ((error as Error).message.includes('UNIQUE')) {
      return NextResponse.json(
        {
          error: 'Email or license number already exists',
          code: 'DUPLICATE_ENTRY',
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if doctor exists
    const existingDoctor = await db
      .select()
      .from(doctors)
      .where(eq(doctors.id, parseInt(id)))
      .limit(1);

    if (existingDoctor.length === 0) {
      return NextResponse.json(
        { error: 'Doctor not found', code: 'DOCTOR_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete doctor
    const deleted = await db
      .delete(doctors)
      .where(eq(doctors.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Doctor deleted successfully',
        doctor: deleted[0],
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