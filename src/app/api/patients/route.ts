import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { patients } from '@/db/schema';
import { eq, like, or } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single patient by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const patient = await db.select()
        .from(patients)
        .where(eq(patients.id, parseInt(id)))
        .limit(1);

      if (patient.length === 0) {
        return NextResponse.json({ 
          error: 'Patient not found',
          code: 'PATIENT_NOT_FOUND' 
        }, { status: 404 });
      }

      return NextResponse.json(patient[0], { status: 200 });
    }

    // List with pagination and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');

    let query = db.select().from(patients);

    if (search) {
      query = query.where(
        or(
          like(patients.firstName, `%${search}%`),
          like(patients.lastName, `%${search}%`),
          like(patients.email, `%${search}%`)
        )
      );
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
      firstName, 
      lastName, 
      email, 
      phone, 
      dateOfBirth, 
      gender,
      address,
      bloodType,
      emergencyContact,
      medicalHistory
    } = body;

    // Validate required fields
    if (!firstName || firstName.trim() === '') {
      return NextResponse.json({ 
        error: "First name is required",
        code: "MISSING_FIRST_NAME" 
      }, { status: 400 });
    }

    if (!lastName || lastName.trim() === '') {
      return NextResponse.json({ 
        error: "Last name is required",
        code: "MISSING_LAST_NAME" 
      }, { status: 400 });
    }

    if (!email || email.trim() === '') {
      return NextResponse.json({ 
        error: "Email is required",
        code: "MISSING_EMAIL" 
      }, { status: 400 });
    }

    if (!phone || phone.trim() === '') {
      return NextResponse.json({ 
        error: "Phone is required",
        code: "MISSING_PHONE" 
      }, { status: 400 });
    }

    if (!dateOfBirth || dateOfBirth.trim() === '') {
      return NextResponse.json({ 
        error: "Date of birth is required",
        code: "MISSING_DATE_OF_BIRTH" 
      }, { status: 400 });
    }

    if (!gender || gender.trim() === '') {
      return NextResponse.json({ 
        error: "Gender is required",
        code: "MISSING_GENDER" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedEmail = email.trim().toLowerCase();
    const sanitizedFirstName = firstName.trim();
    const sanitizedLastName = lastName.trim();
    const sanitizedPhone = phone.trim();
    const sanitizedDateOfBirth = dateOfBirth.trim();
    const sanitizedGender = gender.trim();

    // Create patient record
    const newPatient = await db.insert(patients)
      .values({
        firstName: sanitizedFirstName,
        lastName: sanitizedLastName,
        email: sanitizedEmail,
        phone: sanitizedPhone,
        dateOfBirth: sanitizedDateOfBirth,
        gender: sanitizedGender,
        address: address?.trim() || null,
        bloodType: bloodType?.trim() || null,
        emergencyContact: emergencyContact?.trim() || null,
        medicalHistory: medicalHistory?.trim() || null,
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newPatient[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    
    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json({ 
        error: 'A patient with this email already exists',
        code: 'DUPLICATE_EMAIL' 
      }, { status: 400 });
    }

    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if patient exists
    const existingPatient = await db.select()
      .from(patients)
      .where(eq(patients.id, parseInt(id)))
      .limit(1);

    if (existingPatient.length === 0) {
      return NextResponse.json({ 
        error: 'Patient not found',
        code: 'PATIENT_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const {
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      gender,
      address,
      bloodType,
      emergencyContact,
      medicalHistory
    } = body;

    // Build update object with only provided fields
    const updates: Record<string, string | null> = {};

    if (firstName !== undefined) {
      if (firstName.trim() === '') {
        return NextResponse.json({ 
          error: "First name cannot be empty",
          code: "INVALID_FIRST_NAME" 
        }, { status: 400 });
      }
      updates.firstName = firstName.trim();
    }

    if (lastName !== undefined) {
      if (lastName.trim() === '') {
        return NextResponse.json({ 
          error: "Last name cannot be empty",
          code: "INVALID_LAST_NAME" 
        }, { status: 400 });
      }
      updates.lastName = lastName.trim();
    }

    if (email !== undefined) {
      if (email.trim() === '') {
        return NextResponse.json({ 
          error: "Email cannot be empty",
          code: "INVALID_EMAIL" 
        }, { status: 400 });
      }
      updates.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      if (phone.trim() === '') {
        return NextResponse.json({ 
          error: "Phone cannot be empty",
          code: "INVALID_PHONE" 
        }, { status: 400 });
      }
      updates.phone = phone.trim();
    }

    if (dateOfBirth !== undefined) {
      if (dateOfBirth.trim() === '') {
        return NextResponse.json({ 
          error: "Date of birth cannot be empty",
          code: "INVALID_DATE_OF_BIRTH" 
        }, { status: 400 });
      }
      updates.dateOfBirth = dateOfBirth.trim();
    }

    if (gender !== undefined) {
      if (gender.trim() === '') {
        return NextResponse.json({ 
          error: "Gender cannot be empty",
          code: "INVALID_GENDER" 
        }, { status: 400 });
      }
      updates.gender = gender.trim();
    }

    if (address !== undefined) {
      updates.address = address?.trim() || null;
    }

    if (bloodType !== undefined) {
      updates.bloodType = bloodType?.trim() || null;
    }

    if (emergencyContact !== undefined) {
      updates.emergencyContact = emergencyContact?.trim() || null;
    }

    if (medicalHistory !== undefined) {
      updates.medicalHistory = medicalHistory?.trim() || null;
    }

    // Update patient
    const updatedPatient = await db.update(patients)
      .set(updates)
      .where(eq(patients.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedPatient[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    
    // Handle unique constraint violation
    if ((error as Error).message.includes('UNIQUE constraint failed')) {
      return NextResponse.json({ 
        error: 'A patient with this email already exists',
        code: 'DUPLICATE_EMAIL' 
      }, { status: 400 });
    }

    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if patient exists
    const existingPatient = await db.select()
      .from(patients)
      .where(eq(patients.id, parseInt(id)))
      .limit(1);

    if (existingPatient.length === 0) {
      return NextResponse.json({ 
        error: 'Patient not found',
        code: 'PATIENT_NOT_FOUND' 
      }, { status: 404 });
    }

    // Delete patient
    const deleted = await db.delete(patients)
      .where(eq(patients.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Patient deleted successfully',
      patient: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}