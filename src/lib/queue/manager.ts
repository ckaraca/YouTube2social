import { Queue, Worker, Job } from 'bullmq';
import { redis } from './redis';
import { prisma } from '@/lib/database/client';
import { publishToSocialMedia } from '@/lib/social/publisher';
import { validateSocialMediaCredentials } from '@/lib/social/publisher';
import { logQueueJob, logError } from '@/lib/utils/logger';
import { Platform, PostStatus, ScheduleStatus } from '@prisma/client';

// Create queues
export const postQueue = new Queue('post-queue', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Create worker
export const postWorker = new Worker(
  'post-queue',
  async (job: Job) => {
    const { postId, platform, content, accessToken, refreshToken } = job.data;
    
    try {
      logQueueJob('post-queue', job.id?.toString() || 'unknown', 'processing');
      
      // Validate credentials before posting
      const isValid = await validateSocialMediaCredentials(platform, accessToken);
      if (!isValid) {
        throw new Error(`Invalid credentials for ${platform}`);
      }
      
      // Publish to social media
      const result = await publishToSocialMedia(platform, content, accessToken, refreshToken);
      
      if (result.success) {
        // Update post status
        await prisma.post.update({
          where: { id: postId },
          data: {
            status: PostStatus.PUBLISHED,
            publishedAt: new Date(),
          },
        });
        
        // Update schedule status
        await prisma.schedule.updateMany({
          where: { postId },
          data: {
            status: ScheduleStatus.COMPLETED,
          },
        });
        
        logQueueJob('post-queue', job.id?.toString() || 'unknown', 'completed');
        return result;
      } else {
        throw new Error(result.error || 'Publishing failed');
      }
    } catch (error) {
      logQueueJob('post-queue', job.id?.toString() || 'unknown', 'failed', error);
      
      // Update schedule status
      await prisma.schedule.updateMany({
        where: { postId },
        data: {
          status: ScheduleStatus.FAILED,
          lastError: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      
      throw error;
    }
  },
  {
    connection: redis,
  }
);

// Error handling
postWorker.on('failed', (job, err) => {
  logError(`Job ${job?.id || 'unknown'} failed:`, err);
});

postWorker.on('completed', (job) => {
  logQueueJob('post-queue', job?.id?.toString() || 'unknown', 'completed');
});

// Schedule a post
export async function schedulePost(
  postId: string,
  platform: Platform,
  content: string,
  accessToken: string,
  refreshToken?: string,
  scheduledTime?: Date
) {
  try {
    const jobData = {
      postId,
      platform,
      content,
      accessToken,
      refreshToken,
    };
    
    const job = await postQueue.add('publish-post', jobData, {
      delay: scheduledTime ? scheduledTime.getTime() - Date.now() : 0,
    });
    
    // Create schedule record
    await prisma.schedule.create({
      data: {
        postId,
        scheduledTime: scheduledTime || new Date(),
        status: ScheduleStatus.PENDING,
      },
    });
    
    logQueueJob('post-queue', job?.id?.toString() || 'unknown', 'scheduled');
    
    return job;
  } catch (error) {
    logError('Failed to schedule post:', error);
    throw error;
  }
}

// Cancel a scheduled post
export async function cancelScheduledPost(postId: string) {
  try {
    // Find and remove job
    const jobs = await postQueue.getJobs(['delayed', 'waiting']);
    const job = jobs.find(j => j.data.postId === postId);
    
    if (job) {
      await job.remove();
    }
    
    // Update schedule status
    await prisma.schedule.updateMany({
      where: { postId },
      data: {
        status: ScheduleStatus.CANCELLED,
      },
    });
    
    logQueueJob('post-queue', postId, 'cancelled');
  } catch (error) {
    logError('Failed to cancel scheduled post:', error);
    throw error;
  }
}

// Get queue status
export async function getQueueStatus() {
  try {
    const waiting = await postQueue.getWaiting();
    const active = await postQueue.getActive();
    const completed = await postQueue.getCompleted();
    const failed = await postQueue.getFailed();
    
    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
    };
  } catch (error) {
    logError('Failed to get queue status:', error);
    throw error;
  }
}

// Retry failed job
export async function retryFailedJob(jobId: string) {
  try {
    const job = await postQueue.getJob(jobId);
    if (job && job.failedReason) {
      await job.retry();
      logQueueJob('post-queue', jobId, 'retried');
    }
  } catch (error) {
    logError('Failed to retry job:', error);
    throw error;
  }
}

// Clean up old jobs
export async function cleanupOldJobs() {
  try {
    // Clean completed jobs older than 24 hours
    const completedJobs = await postQueue.getCompleted();
    const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
    
    for (const job of completedJobs) {
      if (job.finishedOn && job.finishedOn < twentyFourHoursAgo) {
        await job.remove();
      }
    }
    
    // Clean failed jobs older than 7 days
    const failedJobs = await postQueue.getFailed();
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    
    for (const job of failedJobs) {
      if (job.finishedOn && job.finishedOn < sevenDaysAgo) {
        await job.remove();
      }
    }
    
    logQueueJob('post-queue', 'cleanup', 'completed');
  } catch (error) {
    logError('Failed to cleanup old jobs:', error);
    throw error;
  }
}