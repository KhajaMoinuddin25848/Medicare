import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { departments } from '@/db/schema';
import { eq, like } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single department by ID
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

      const department = await db.select()
        .from(departments)
        .where(eq(departments.id, parseInt(id)))
        .limit(1);

      if (department.length === 0) {
        return NextResponse.json(
          { error: 'Department not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(department[0], { status: 200 });
    }

    // List all departments with pagination and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');

    let query = db.select().from(departments);

    if (search) {
      query = query.where(like(departments.name, `%${search}%`));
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
    const { name, description, headDoctorId } = body;

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json(
        {
          error: 'Name is required and must be a non-empty string',
          code: 'MISSING_REQUIRED_FIELD'
        },
        { status: 400 }
      );
    }

    // Prepare insert data
    const insertData: {
      name: string;
      description?: string;
      headDoctorId?: number;
      createdAt: string;
    } = {
      name: name.trim(),
      createdAt: new Date().toISOString()
    };

    if (description !== undefined && description !== null) {
      insertData.description = typeof description === 'string' ? description.trim() : description;
    }

    if (headDoctorId !== undefined && headDoctorId !== null) {
      if (isNaN(parseInt(headDoctorId))) {
        return NextResponse.json(
          {
            error: 'Head doctor ID must be a valid integer',
            code: 'INVALID_HEAD_DOCTOR_ID'
          },
          { status: 400 }
        );
      }
      insertData.headDoctorId = parseInt(headDoctorId);
    }

    const newDepartment = await db.insert(departments)
      .values(insertData)
      .returning();

    return NextResponse.json(newDepartment[0], { status: 201 });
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        {
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    // Check if department exists
    const existing = await db.select()
      .from(departments)
      .where(eq(departments.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Department not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, description, headDoctorId } = body;

    // Prepare update data
    const updateData: {
      name?: string;
      description?: string | null;
      headDoctorId?: number | null;
    } = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim() === '') {
        return NextResponse.json(
          {
            error: 'Name must be a non-empty string',
            code: 'INVALID_NAME'
          },
          { status: 400 }
        );
      }
      updateData.name = name.trim();
    }

    if (description !== undefined) {
      updateData.description = description === null ? null : (typeof description === 'string' ? description.trim() : description);
    }

    if (headDoctorId !== undefined) {
      if (headDoctorId === null) {
        updateData.headDoctorId = null;
      } else if (isNaN(parseInt(headDoctorId))) {
        return NextResponse.json(
          {
            error: 'Head doctor ID must be a valid integer or null',
            code: 'INVALID_HEAD_DOCTOR_ID'
          },
          { status: 400 }
        );
      } else {
        updateData.headDoctorId = parseInt(headDoctorId);
      }
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        {
          error: 'No valid fields to update',
          code: 'NO_UPDATE_FIELDS'
        },
        { status: 400 }
      );
    }

    const updated = await db.update(departments)
      .set(updateData)
      .where(eq(departments.id, parseInt(id)))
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        {
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    // Check if department exists
    const existing = await db.select()
      .from(departments)
      .where(eq(departments.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Department not found' },
        { status: 404 }
      );
    }

    const deleted = await db.delete(departments)
      .where(eq(departments.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Department deleted successfully',
        department: deleted[0]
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