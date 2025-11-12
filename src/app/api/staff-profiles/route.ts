import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { staffProfiles } from '@/db/schema';
import { eq, like, or, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const record = await db.select()
        .from(staffProfiles)
        .where(eq(staffProfiles.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ 
          error: 'Staff profile not found',
          code: 'NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(staffProfiles);

    // Search by userId or specialization
    if (search) {
      query = query.where(
        or(
          like(staffProfiles.userId, `%${search}%`),
          like(staffProfiles.specialization, `%${search}%`)
        )
      );
    }

    // Apply sorting
    if (order === 'asc') {
      query = query.orderBy(staffProfiles[sort as keyof typeof staffProfiles]);
    } else {
      query = query.orderBy(staffProfiles[sort as keyof typeof staffProfiles]);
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
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json({ 
        error: "User ID cannot be provided in request body",
        code: "USER_ID_NOT_ALLOWED" 
      }, { status: 400 });
    }

    const {
      departmentId,
      specialization,
      licenseNumber,
      qualifications,
      yearsOfExperience,
      shiftSchedule,
      contactNumber,
      emergencyContact,
      joiningDate
    } = body;

    // Validate departmentId if provided
    if (departmentId !== undefined && departmentId !== null) {
      if (typeof departmentId !== 'number' || isNaN(departmentId)) {
        return NextResponse.json({ 
          error: "Department ID must be a valid number",
          code: "INVALID_DEPARTMENT_ID" 
        }, { status: 400 });
      }
    }

    // Validate yearsOfExperience if provided
    if (yearsOfExperience !== undefined && yearsOfExperience !== null) {
      if (typeof yearsOfExperience !== 'number' || yearsOfExperience < 0) {
        return NextResponse.json({ 
          error: "Years of experience must be a non-negative number",
          code: "INVALID_YEARS_OF_EXPERIENCE" 
        }, { status: 400 });
      }
    }

    // Validate shiftSchedule if provided (must be valid JSON)
    if (shiftSchedule !== undefined && shiftSchedule !== null) {
      if (typeof shiftSchedule !== 'object') {
        return NextResponse.json({ 
          error: "Shift schedule must be a valid JSON object",
          code: "INVALID_SHIFT_SCHEDULE" 
        }, { status: 400 });
      }
    }

    const now = new Date().toISOString();

    const newStaffProfile = await db.insert(staffProfiles)
      .values({
        userId: user.id,
        departmentId: departmentId ?? null,
        specialization: specialization?.trim() ?? null,
        licenseNumber: licenseNumber?.trim() ?? null,
        qualifications: qualifications?.trim() ?? null,
        yearsOfExperience: yearsOfExperience ?? null,
        shiftSchedule: shiftSchedule ?? null,
        contactNumber: contactNumber?.trim() ?? null,
        emergencyContact: emergencyContact?.trim() ?? null,
        joiningDate: joiningDate ?? null,
        createdAt: now,
      })
      .returning();

    return NextResponse.json(newStaffProfile[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json({ 
        error: "User ID cannot be provided in request body",
        code: "USER_ID_NOT_ALLOWED" 
      }, { status: 400 });
    }

    // Check if record exists and belongs to user
    const existing = await db.select()
      .from(staffProfiles)
      .where(and(
        eq(staffProfiles.id, parseInt(id)),
        eq(staffProfiles.userId, user.id)
      ))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Staff profile not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const {
      departmentId,
      specialization,
      licenseNumber,
      qualifications,
      yearsOfExperience,
      shiftSchedule,
      contactNumber,
      emergencyContact,
      joiningDate
    } = body;

    // Validate departmentId if provided
    if (departmentId !== undefined && departmentId !== null) {
      if (typeof departmentId !== 'number' || isNaN(departmentId)) {
        return NextResponse.json({ 
          error: "Department ID must be a valid number",
          code: "INVALID_DEPARTMENT_ID" 
        }, { status: 400 });
      }
    }

    // Validate yearsOfExperience if provided
    if (yearsOfExperience !== undefined && yearsOfExperience !== null) {
      if (typeof yearsOfExperience !== 'number' || yearsOfExperience < 0) {
        return NextResponse.json({ 
          error: "Years of experience must be a non-negative number",
          code: "INVALID_YEARS_OF_EXPERIENCE" 
        }, { status: 400 });
      }
    }

    // Validate shiftSchedule if provided
    if (shiftSchedule !== undefined && shiftSchedule !== null) {
      if (typeof shiftSchedule !== 'object') {
        return NextResponse.json({ 
          error: "Shift schedule must be a valid JSON object",
          code: "INVALID_SHIFT_SCHEDULE" 
        }, { status: 400 });
      }
    }

    const updates: any = {};

    if (departmentId !== undefined) updates.departmentId = departmentId;
    if (specialization !== undefined) updates.specialization = specialization?.trim() ?? null;
    if (licenseNumber !== undefined) updates.licenseNumber = licenseNumber?.trim() ?? null;
    if (qualifications !== undefined) updates.qualifications = qualifications?.trim() ?? null;
    if (yearsOfExperience !== undefined) updates.yearsOfExperience = yearsOfExperience;
    if (shiftSchedule !== undefined) updates.shiftSchedule = shiftSchedule;
    if (contactNumber !== undefined) updates.contactNumber = contactNumber?.trim() ?? null;
    if (emergencyContact !== undefined) updates.emergencyContact = emergencyContact?.trim() ?? null;
    if (joiningDate !== undefined) updates.joiningDate = joiningDate;

    const updated = await db.update(staffProfiles)
      .set(updates)
      .where(and(
        eq(staffProfiles.id, parseInt(id)),
        eq(staffProfiles.userId, user.id)
      ))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ 
        error: 'Staff profile not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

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
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists and belongs to user
    const existing = await db.select()
      .from(staffProfiles)
      .where(and(
        eq(staffProfiles.id, parseInt(id)),
        eq(staffProfiles.userId, user.id)
      ))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Staff profile not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(staffProfiles)
      .where(and(
        eq(staffProfiles.id, parseInt(id)),
        eq(staffProfiles.userId, user.id)
      ))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ 
        error: 'Staff profile not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    return NextResponse.json({ 
      message: 'Staff profile deleted successfully',
      data: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}