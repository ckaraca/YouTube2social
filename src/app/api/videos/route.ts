import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/nextauth';
import prisma from '@/lib/database/client';
import { extractTranscript } from '@/lib/youtube/transcript';
import { queueManager } from '@/lib/queue/queue-manager';
import { ApiResponse } from '@/types';

// GET /api/videos - Get user's videos
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const [videos, total] = await Promise.all([
      prisma.video.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.video.count({ where: { userId: user.id } })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        videos,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch videos' },
      { status: 500 }
    );
  }
}

// POST /api/videos - Process new YouTube video
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { youtubeUrl } = body;

    if (!youtubeUrl) {
      return NextResponse.json(
        { success: false, error: 'YouTube URL is required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Check if video already exists
    const existingVideo = await prisma.video.findFirst({
      where: { youtubeUrl, userId: user.id }
    });

    if (existingVideo) {
      return NextResponse.json({
        success: true,
        data: { video: existingVideo },
        message: 'Video already exists'
      });
    }

    // Extract transcript
    const { transcript, title, duration } = await extractTranscript(youtubeUrl);

    // Create video record
    const video = await prisma.video.create({
      data: {
        userId: user.id,
        youtubeUrl,
        title,
        transcript,
        duration,
      }
    });

    // Add to processing queue
    await queueManager.addToVideoQueue(video.id, youtubeUrl);

    return NextResponse.json({
      success: true,
      data: { video },
      message: 'Video processed successfully'
    });
  } catch (error) {
    console.error('Error processing video:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process video' },
      { status: 500 }
    );
  }
}

// DELETE /api/videos/:id - Delete video
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const video = await prisma.video.findFirst({
      where: { id, userId: user.id }
    });

    if (!video) {
      return NextResponse.json({ success: false, error: 'Video not found' }, { status: 404 });
    }

    await prisma.video.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete video' },
      { status: 500 }
    );
  }
}