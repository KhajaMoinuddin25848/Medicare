import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { auditLogs } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';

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

      const record = await db.select()
        .from(auditLogs)
        .where(eq(auditLogs.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Audit log not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0]);
    }

    // List with filters and pagination
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const userId = searchParams.get('userId');
    const actionType = searchParams.get('actionType');
    const module = searchParams.get('module');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(auditLogs);

    // Build filter conditions
    const conditions = [];

    if (userId) {
      conditions.push(eq(auditLogs.userId, userId));
    }

    if (actionType) {
      conditions.push(eq(auditLogs.actionType, actionType));
    }

    if (module) {
      conditions.push(eq(auditLogs.module, module));
    }

    if (search) {
      conditions.push(
        or(
          like(auditLogs.description, `%${search}%`),
          like(auditLogs.actionType, `%${search}%`),
          like(auditLogs.module, `%${search}%`)
        )
      );
    }

    // Apply filters if any exist
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting
    if (order === 'asc') {
      query = query.orderBy(auditLogs[sort as keyof typeof auditLogs] || auditLogs.createdAt);
    } else {
      query = query.orderBy(desc(auditLogs[sort as keyof typeof auditLogs] || auditLogs.createdAt));
    }

    // Apply pagination
    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results);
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
      userId,
      actionType,
      module,
      recordId,
      description,
      ipAddress,
      userAgent
    } = body;

    // Validate required fields
    if (!actionType) {
      return NextResponse.json(
        { 
          error: 'Action type is required',
          code: 'MISSING_ACTION_TYPE' 
        },
        { status: 400 }
      );
    }

    if (!module) {
      return NextResponse.json(
        { 
          error: 'Module is required',
          code: 'MISSING_MODULE' 
        },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedData = {
      userId: userId || null,
      actionType: actionType.trim(),
      module: module.trim(),
      recordId: recordId ? recordId.toString().trim() : null,
      description: description ? description.trim() : null,
      ipAddress: ipAddress ? ipAddress.trim() : null,
      userAgent: userAgent ? userAgent.trim() : null,
      createdAt: new Date().toISOString()
    };

    // Insert audit log
    const newAuditLog = await db.insert(auditLogs)
      .values(sanitizedData)
      .returning();

    return NextResponse.json(newAuditLog[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}