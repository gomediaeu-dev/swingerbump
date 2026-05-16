import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { generateSerendipityMatches } from '@/lib/claude';
import { canAccessFeature } from '@/lib/feature-gate';
import { rateLimits } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const userId = await getCurrentUser(req);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Feature gate: serendipity requires premium
    const { allowed, reason } = await canAccessFeature(userId, 'serendipity');
    if (!allowed) {
      return NextResponse.json({ error: reason || 'Feature not available' }, { status: 402 });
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

      // Parse JSON fields for Claude API
      const userForClaude = {
        ...user,
        interests: user.interests ? JSON.parse(user.interests) : [],
        lookingFor: user.lookingFor ? JSON.parse(user.lookingFor) : [],
      };

      // Get verified users for candidate pool
      const allCandidates = await prisma.user.findMany({
        where: {
          isVerified: true,
          isActive: true,
          id: { not: userId },
        },
        select: {
          id: true,
          firstName: true,
          dateOfBirth: true,
          location: true,
          interests: true,
          avatar: true,
          discretionLevel: true,
          isVerified: true,
          lookingFor: true, // Get as JSON string to filter in JS
        },
        take: 50,
      });

      // Filter by gender match in application layer (since we're using JSON strings in SQLite)
      const userGender = user.gender;
      const candidates = allCandidates.filter((c: any) => {
        const lookingFor = c.lookingFor ? JSON.parse(c.lookingFor) : [];
        return lookingFor.includes(userGender) || lookingFor.includes('everyone');
      });

      // Generate AI-ranked top 5 (candidates already have interests parsed)
      const topMatches = await generateSerendipityMatches(
        userForClaude,
        candidates.map((c: any) => ({
          ...c,
          interests: c.interests ? JSON.parse(c.interests) : [],
          lookingFor: c.lookingFor ? JSON.parse(c.lookingFor) : [],
        })).slice(0, 20)
      );

      // Create selection with JSON stringified IDs
      selection = await prisma.serendipitySelection.create({
        data: {
          userId,
          selectedUserIds: JSON.stringify(topMatches.map((m) => m.id)),
        },
      });
    }

    // Parse selectedUserIds from JSON string
    const selectedIdsList = selection.selectedUserIds
      ? JSON.parse(selection.selectedUserIds)
      : [];

    // Get actual user data for selected IDs
    const selectedUsers = await prisma.user.findMany({
      where: {
        id: {
          in: selectedIdsList,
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

    // Calculate ages and parse interests from JSON
    const usersWithAge = selectedUsers.map((u: any) => ({
      ...u,
      age: new Date().getFullYear() - u.dateOfBirth.getFullYear(),
      interests: u.interests ? JSON.parse(u.interests) : [],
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
      // Parse, add, and stringify likedIds
      const likedIds = selection.likedIds ? JSON.parse(selection.likedIds) : [];
      likedIds.push(selectedUserId);

      const updated = await prisma.serendipitySelection.update({
        where: { id: selectionId },
        data: {
          likedIds: JSON.stringify(likedIds),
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
      // Parse, add, and stringify passedIds
      const passedIds = selection.passedIds ? JSON.parse(selection.passedIds) : [];
      passedIds.push(selectedUserId);

      const updated = await prisma.serendipitySelection.update({
        where: { id: selectionId },
        data: {
          passedIds: JSON.stringify(passedIds),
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
