import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';

const VALID_ROLES = [
  'Admin',
  'Doctor',
  'Nurse',
  'Reception',
  'Lab Technician',
  'Radiologist',
  'Pharmacist',
  'Billing Staff',
  'Insurance Coordinator',
];

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { role } = body;

    if (!role) {
      return NextResponse.json(
        { error: 'Role is required', code: 'MISSING_ROLE' },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role', code: 'INVALID_ROLE' },
        { status: 400 }
      );
    }

    // Update user role
    const updated = await db
      .update(user)
      .set({ role, status: 'active' })
      .where(eq(user.id, currentUser.id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Role updated successfully',
      user: {
        id: updated[0].id,
        name: updated[0].name,
        email: updated[0].email,
        role: updated[0].role,
        status: updated[0].status,
      },
    });
  } catch (error) {
    console.error('Update role error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
