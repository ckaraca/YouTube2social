#!/usr/bin/env node

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local first, then .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { Command } from 'commander';
import { extractTranscript } from '@/lib/youtube/transcript';
import { generateContent } from '@/lib/ai/summarizer';
import { queueManager } from '@/lib/queue/queue-manager';
import prisma from '@/lib/database/client';
import { Platform } from '@prisma/client';
import { logInfo, logError } from '@/lib/utils/logger';

const program = new Command();

program
  .name('youtube-social-cli')
  .description('CLI for YouTube to Social Media Automation')
  .version('1.0.0');

// Process YouTube video
program
  .command('process-video')
  .description('Process a YouTube video and generate social media content')
  .argument('<url>', 'YouTube video URL')
  .option('-p, --platforms <platforms...>', 'Target platforms (twitter, linkedin, instagram)', ['twitter', 'linkedin'])
  .option('-t, --tone <tone>', 'Content tone (professional, educational, casual, inspirational)', 'professional')
  .option('-s, --schedule <date>', 'Schedule for publishing (ISO date string)')
  .action(async (url: string, options: any) => {
    try {
      logInfo(`Processing video: ${url}`);
      
      // Extract transcript
      const { transcript, title } = await extractTranscript(url);
      logInfo(`Extracted transcript for: ${title}`);
      
      // Create video record
      const video = await prisma.video.create({
        data: {
          userId: 'cli-user', // In production, get from auth
          youtubeUrl: url,
          title,
          transcript,
        }
      });
      
      // Generate content
      const content = await generateContent(
        transcript,
        options.platforms,
        options.tone
      );
      
      // Create posts
      const posts = [];
      for (const platform of options.platforms) {
        const postContent = content[platform as keyof typeof content];
        const post = await prisma.post.create({
          data: {
            videoId: video.id,
            userId: 'cli-user',
            platform: platform.toUpperCase() as Platform,
            content: typeof postContent === 'string' ? postContent : postContent.join('\n\n'),
            tone: options.tone.toUpperCase(),
            status: options.schedule ? 'SCHEDULED' : 'DRAFT',
            scheduledFor: options.schedule ? new Date(options.schedule) : undefined,
          }
        });
        
        posts.push(post);
        
        if (options.schedule) {
          await queueManager.addToSchedulingQueue(post.id, new Date(options.schedule));
        }
      }
      
      logInfo(`Created ${posts.length} posts for platforms: ${options.platforms.join(', ')}`);
      
      // Output results
      console.log(JSON.stringify({
        video: { id: video.id, title: video.title },
        posts: posts.map(p => ({ id: p.id, platform: p.platform, status: p.status })),
        content
      }, null, 2));
      
    } catch (error) {
      logError('Error processing video:', error);
      process.exit(1);
    }
  });

// List videos
program
  .command('list-videos')
  .description('List all processed videos')
  .option('-l, --limit <number>', 'Number of videos to show', '10')
  .action(async (options: any) => {
    try {
      const videos = await prisma.video.findMany({
        take: parseInt(options.limit),
        orderBy: { createdAt: 'desc' },
        include: { posts: true }
      });
      
      console.table(videos.map(v => ({
        id: v.id.substring(0, 8),
        title: v.title.substring(0, 50),
        posts: v.posts.length,
        created: v.createdAt.toISOString().split('T')[0]
      })));
      
    } catch (error) {
      logError('Error listing videos:', error);
      process.exit(1);
    }
  });

// List posts
program
  .command('list-posts')
  .description('List all posts')
  .option('-p, --platform <platform>', 'Filter by platform')
  .option('-s, --status <status>', 'Filter by status (DRAFT, SCHEDULED, PUBLISHED, FAILED)')
  .option('-l, --limit <number>', 'Number of posts to show', '10')
  .action(async (options: any) => {
    try {
      const where: any = {};
      if (options.platform) where.platform = options.platform.toUpperCase();
      if (options.status) where.status = options.status.toUpperCase();
      
      const posts = await prisma.post.findMany({
        where,
        take: parseInt(options.limit),
        orderBy: { createdAt: 'desc' },
        include: { video: true }
      });
      
      console.table(posts.map(p => ({
        id: p.id.substring(0, 8),
        platform: p.platform,
        status: p.status,
        video: p.video.title.substring(0, 30),
        scheduled: p.scheduledFor?.toISOString().split('T')[0] || '-'
      })));
      
    } catch (error) {
      logError('Error listing posts:', error);
      process.exit(1);
    }
  });

// Publish post immediately
program
  .command('publish-post')
  .description('Publish a post immediately')
  .argument('<postId>', 'Post ID to publish')
  .action(async (postId: string) => {
    try {
      const post = await prisma.post.findUnique({
        where: { id: postId }
      });
      
      if (!post) {
        logError('Post not found');
        process.exit(1);
      }
      
      await queueManager.addToPublishingQueue(postId);
      logInfo(`Post ${postId} added to publishing queue`);
      
    } catch (error) {
      logError('Error publishing post:', error);
      process.exit(1);
    }
  });

// Queue status
program
  .command('queue-status')
  .description('Check queue status')
  .action(async () => {
    try {
      const status = await queueManager.getQueueStatus('post-queue');
      console.log('Queue Status:', status);
    } catch (error) {
      logError('Error checking queue status:', error);
      process.exit(1);
    }
  });

// Export posts
program
  .command('export-posts')
  .description('Export posts to file')
  .option('-f, --format <format>', 'Export format (json, csv, md)', 'json')
  .option('-o, --output <file>', 'Output file path')
  .action(async (options: any) => {
    try {
      const posts = await prisma.post.findMany({
        include: { video: true },
        orderBy: { createdAt: 'desc' }
      });
      
      const data = posts.map(p => ({
        id: p.id,
        platform: p.platform,
        content: p.content,
        status: p.status,
        videoTitle: p.video.title,
        scheduledFor: p.scheduledFor,
        createdAt: p.createdAt
      }));
      
      const output = JSON.stringify(data, null, 2);
      
      if (options.output) {
        const fs = require('fs');
        fs.writeFileSync(options.output, output);
        logInfo(`Exported ${posts.length} posts to ${options.output}`);
      } else {
        console.log(output);
      }
      
    } catch (error) {
      logError('Error exporting posts:', error);
      process.exit(1);
    }
  });

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logInfo('Received SIGTERM, shutting down gracefully...');
  await queueManager.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logInfo('Received SIGINT, shutting down gracefully...');
  await queueManager.close();
  process.exit(0);
});

// Parse CLI arguments
program.parse(process.argv);