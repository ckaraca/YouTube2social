import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/database/client';
import { extractTranscript } from '@/lib/youtube/transcript';
import { generateContent } from '@/lib/ai/summarizer';
import { Platform, Tone } from '@prisma/client';

// POST /api/videos/process-guest - Process video without authentication
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { youtubeUrl } = body;

    if (!youtubeUrl) {
      return NextResponse.json(
        { success: false, error: 'YouTube URL is required' },
        { status: 400 }
      );
    }

    // Get or create guest user
    let guestUser = await prisma.user.findUnique({
      where: { email: 'guest@youtube2social.local' }
    });

    if (!guestUser) {
      guestUser = await prisma.user.create({
        data: {
          email: 'guest@youtube2social.local',
          name: 'Guest User',
        }
      });
    }

    // Check if video already exists for guest
    const existingVideo = await prisma.video.findFirst({
      where: { youtubeUrl, userId: guestUser.id },
      include: {
        posts: true,
      }
    });

    if (existingVideo) {
      return NextResponse.json({
        success: true,
        data: { video: existingVideo },
        message: 'Video already processed'
      });
    }

    // Extract transcript
    let transcript: string;
    let title: string;
    let duration: number | undefined;

    try {
      const result = await extractTranscript(youtubeUrl);
      transcript = result.transcript;
      title = result.title;
      duration = result.duration;
    } catch (extractError) {
      console.error('Transcript extraction failed:', extractError);
      return NextResponse.json(
        {
          success: false,
          error: extractError instanceof Error
            ? extractError.message
            : 'Failed to extract transcript. Please ensure the video has captions/subtitles enabled.'
        },
        { status: 400 }
      );
    }

    // Create video record
    const video = await prisma.video.create({
      data: {
        userId: guestUser.id,
        youtubeUrl,
        title,
        transcript,
        duration,
      }
    });

    // Generate content for each platform
    const platforms = [
      { platform: Platform.TWITTER, name: 'twitter' },
      { platform: Platform.LINKEDIN, name: 'linkedin' },
      { platform: Platform.INSTAGRAM, name: 'instagram' }
    ];
    const tone = Tone.PROFESSIONAL;

    const contentPromises = platforms.map(async ({ platform, name }) => {
      // Generate platform-specific content
      const content = await generateContent(transcript, [name], 'professional');

      // Extract the specific platform content
      const platformContent = content[name as keyof typeof content] as string;

      return prisma.post.create({
        data: {
          videoId: video.id,
          userId: guestUser.id,
          platform,
          content: platformContent,
          tone,
        }
      });
    });

    const posts = await Promise.all(contentPromises);

    // Fetch video with posts
    const videoWithPosts = await prisma.video.findUnique({
      where: { id: video.id },
      include: { posts: true }
    });

    return NextResponse.json({
      success: true,
      data: { video: videoWithPosts },
      message: 'Video processed successfully'
    });
  } catch (error) {
    console.error('Error processing video:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process video'
      },
      { status: 500 }
    );
  }
}
