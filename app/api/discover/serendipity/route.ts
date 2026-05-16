import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { generateSerendipityMatches } from '@/lib/claude';

export async function GET(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get today's selection or create new
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let selection = await prisma.serendipitySelection.findFirst({
      where: {
        userId,
        createdAt: {
          gte: today,
        },
      },
    });

    if (!selection) {
      // Get current user profile
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      // Get verified users matching criteria
      const candidates = await prisma.user.findMany({
        where: {
          isVerified: true,
          isActive: true,
          id: { not: userId },
          // Match gender preferences and location proximity (rough)
          lookingFor: {
            hasSome: user.gender ? [user.gender] : ['everyone'],
          },
        },
        select: {
          id: true,
          firstName: true,
          age: false, // will calculate
          location: true,
          interests: true,
          avatar: true,
          discretionLevel: true,
          isVerified: true,
        },
        take: 50,
      });

      // Generate AI-ranked top 5
      const topMatches = await generateSerendipityMatches(
        user,
        candidates.slice(0, 20)
      );

      // Create selection
      selection = await prisma.serendipitySelection.create({
        data: {
          userId,
          selectedUserIds: topMatches.map((m) => m.id),
        },
      });
    }

    // Get actual user data for selected IDs
    const selectedUsers = await prisma.user.findMany({
      where: {
        id: {
          in: selection.selectedUserIds,
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        avatar: true,
        location: true,
        interests: true,
        discretionLevel: true,
        isVerified: true,
        dateOfBirth: true,
      },
    });

    // Calculate ages
    const usersWithAge = selectedUsers.map((u: any) => ({
      ...u,
      age: new Date().getFullYear() - u.dateOfBirth.getFullYear(),
    }));

    return NextResponse.json({
      selection: {
        id: selection.id,
        current: usersWithAge[selection.viewedIndex] || null,
        remaining: usersWithAge.length - selection.viewedIndex,
        allMatches: usersWithAge,
      },
    });
  } catch (error) {
    console.error('Serendipity GET error:', error);
    return NextResponse.json(
      { error: 'Failed to get serendipity selection' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, selectedUserId, selectionId } = await req.json();

    if (!selectionId || !selectedUserId) {
      return NextResponse.json(
        { error: 'Missing selectionId or selectedUserId' },
        { status: 400 }
      );
    }

    const selection = await prisma.serendipitySelection.findUnique({
      where: { id: selectionId },
    });

    if (!selection || selection.userId !== userId) {
      return NextResponse.json({ error: 'Selection not found' }, { status: 404 });
    }

    if (action === 'like') {
      // Add to likedIds
      const updated = await prisma.serendipitySelection.update({
        where: { id: selectionId },
        data: {
          likedIds: {
            push: selectedUserId,
          },
          viewedIndex: {
            increment: 1,
          },
        },
      });

      // Also create Like record
      await prisma.like.upsert({
        where: {
          likerId_likedId: {
            likerId: userId,
            likedId: selectedUserId,
          },
        },
        create: {
          likerId: userId,
          likedId: selectedUserId,
        },
        update: {},
      });

      return NextResponse.json({ selection: updated });
    } else if (action === 'pass') {
      // Add to passedIds
      const updated = await prisma.serendipitySelection.update({
        where: { id: selectionId },
        data: {
          passedIds: {
            push: selectedUserId,
          },
          viewedIndex: {
            increment: 1,
          },
        },
      });

      return NextResponse.json({ selection: updated });
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Serendipity POST error:', error);
    return NextResponse.json(
      { error: 'Failed to update serendipity' },
      { status: 500 }
    );
  }
}
