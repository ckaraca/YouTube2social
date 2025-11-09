import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/nextauth';
import prisma from '@/lib/database/client';
import { Platform, Tone, PostStatus } from '@prisma/client';
import { ApiResponse } from '@/types';

// GET /api/posts - Get user's posts
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const platform = searchParams.get('platform') as Platform | null;
    const status = searchParams.get('status') as PostStatus | null;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const where: any = { userId: user.id };
    if (platform) where.platform = platform;
    if (status) where.status = status;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: { video: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.post.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        posts,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching posts:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch posts' },
      { status: 500 }
    );
  }
}

// POST /api/posts - Create new posts from video
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { videoId, platforms, tone, scheduledFor } = body;

    if (!videoId || !platforms || !Array.isArray(platforms) || platforms.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Video ID and platforms are required' },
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

    const video = await prisma.video.findFirst({
      where: { id: videoId, userId: user.id },
      include: { user: true }
    });

    if (!video) {
      return NextResponse.json({ success: false, error: 'Video not found' }, { status: 404 });
    }

    // For now, create simple posts without AI generation
    const posts = [];
    
    for (const platform of platforms) {
      const content = `Generated content for ${platform} from video: ${video.title}`;
      
      const post = await prisma.post.create({
        data: {
          videoId,
          userId: user.id,
          platform: platform as Platform,
          content: content,
          tone: (tone as Tone) || 'NEUTRAL',
          status: scheduledFor ? 'SCHEDULED' : 'DRAFT',
          scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        }
      });

      posts.push(post);
    }

    return NextResponse.json({
      success: true,
      data: { posts },
      message: `Successfully created ${posts.length} posts`
    });
  } catch (error) {
    console.error('Error creating posts:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create posts' },
      { status: 500 }
    );
  }
}

// PATCH /api/posts/:id - Update post
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { content, status, scheduledFor } = body;

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const post = await prisma.post.findFirst({
      where: { id, userId: user.id }
    });

    if (!post) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (content !== undefined) updateData.content = content;
    if (status !== undefined) updateData.status = status;
    if (scheduledFor !== undefined) updateData.scheduledFor = new Date(scheduledFor);

    const updatedPost = await prisma.post.update({
      where: { id },
      data: updateData,
      include: { video: true }
    });

    return NextResponse.json({
      success: true,
      data: { post: updatedPost },
      message: 'Post updated successfully'
    });
  } catch (error) {
    console.error('Error updating post:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update post' },
      { status: 500 }
    );
  }
}

// DELETE /api/posts/:id - Delete post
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

    const post = await prisma.post.findFirst({
      where: { id, userId: user.id }
    });

    if (!post) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });
    }

    await prisma.post.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete post' },
      { status: 500 }
    );
  }
}