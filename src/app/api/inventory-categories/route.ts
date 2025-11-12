import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inventoryCategories } from '@/db/schema';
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

      const category = await db.select()
        .from(inventoryCategories)
        .where(eq(inventoryCategories.id, parseInt(id)))
        .limit(1);

      if (category.length === 0) {
        return NextResponse.json({ 
          error: 'Inventory category not found',
          code: 'CATEGORY_NOT_FOUND'
        }, { status: 404 });
      }

      return NextResponse.json(category[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const categoryType = searchParams.get('categoryType');

    let query = db.select().from(inventoryCategories);

    // Build WHERE conditions
    const conditions = [];

    if (search) {
      conditions.push(like(inventoryCategories.categoryName, `%${search}%`));
    }

    if (categoryType) {
      conditions.push(eq(inventoryCategories.categoryType, categoryType));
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
    const { categoryName, categoryType, description } = body;

    // Validate required fields
    if (!categoryName || categoryName.trim() === '') {
      return NextResponse.json({ 
        error: "Category name is required",
        code: "MISSING_CATEGORY_NAME" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedCategoryName = categoryName.trim();
    const sanitizedCategoryType = categoryType?.trim() || null;
    const sanitizedDescription = description?.trim() || null;

    // Validate categoryType if provided
    if (sanitizedCategoryType && !['Medical', 'General', 'Equipment'].includes(sanitizedCategoryType)) {
      return NextResponse.json({ 
        error: "Category type must be one of: Medical, General, Equipment",
        code: "INVALID_CATEGORY_TYPE" 
      }, { status: 400 });
    }

    // Create new inventory category
    const newCategory = await db.insert(inventoryCategories)
      .values({
        categoryName: sanitizedCategoryName,
        categoryType: sanitizedCategoryType,
        description: sanitizedDescription,
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newCategory[0], { status: 201 });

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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();
    const { categoryName, categoryType, description } = body;

    // Check if record exists
    const existing = await db.select()
      .from(inventoryCategories)
      .where(eq(inventoryCategories.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Inventory category not found',
        code: 'CATEGORY_NOT_FOUND'
      }, { status: 404 });
    }

    // Build update object with only provided fields
    const updates: Record<string, any> = {};

    if (categoryName !== undefined) {
      const sanitizedCategoryName = categoryName.trim();
      if (sanitizedCategoryName === '') {
        return NextResponse.json({ 
          error: "Category name cannot be empty",
          code: "INVALID_CATEGORY_NAME" 
        }, { status: 400 });
      }
      updates.categoryName = sanitizedCategoryName;
    }

    if (categoryType !== undefined) {
      const sanitizedCategoryType = categoryType?.trim() || null;
      if (sanitizedCategoryType && !['Medical', 'General', 'Equipment'].includes(sanitizedCategoryType)) {
        return NextResponse.json({ 
          error: "Category type must be one of: Medical, General, Equipment",
          code: "INVALID_CATEGORY_TYPE" 
        }, { status: 400 });
      }
      updates.categoryType = sanitizedCategoryType;
    }

    if (description !== undefined) {
      updates.description = description?.trim() || null;
    }

    // Perform update
    const updated = await db.update(inventoryCategories)
      .set(updates)
      .where(eq(inventoryCategories.id, parseInt(id)))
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

    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(inventoryCategories)
      .where(eq(inventoryCategories.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'Inventory category not found',
        code: 'CATEGORY_NOT_FOUND'
      }, { status: 404 });
    }

    // Delete the record
    const deleted = await db.delete(inventoryCategories)
      .where(eq(inventoryCategories.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Inventory category deleted successfully',
      deletedCategory: deleted[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}