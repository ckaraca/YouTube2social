import { postQueue, postWorker, schedulePost, cancelScheduledPost, getQueueStatus, retryFailedJob, cleanupOldJobs } from './manager';
import { logInfo, logError } from '@/lib/utils/logger';

export class QueueManager {
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Start the worker
      await postWorker.waitUntilReady();
      this.isInitialized = true;
      logInfo('Queue manager initialized successfully');
    } catch (error) {
      logError('Failed to initialize queue manager:', error);
      throw error;
    }
  }

  async addToVideoQueue(videoId: string, youtubeUrl: string) {
    // For video processing, we can add a separate queue if needed
    // For now, we'll just log it as the video is already processed
    logInfo(`Video ${videoId} from ${youtubeUrl} processed`);
  }

  async addToSchedulingQueue(postId: string, scheduledTime: Date) {
    // This will be handled by the schedulePost function
    logInfo(`Post ${postId} scheduled for ${scheduledTime}`);
  }

  async addToPublishingQueue(postId: string) {
    // Find the post and publish it immediately
    const { prisma } = await import('@/lib/database/client');
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { video: true }
    });

    if (!post) {
      throw new Error('Post not found');
    }

    // Get social account
    const socialAccount = await prisma.socialAccount.findFirst({
      where: { 
        userId: post.userId,
        platform: post.platform 
      }
    });

    if (!socialAccount) {
      throw new Error('Social account not found');
    }

    // Schedule for immediate publishing
    await schedulePost(
      post.id,
      post.platform,
      post.content,
      socialAccount.accessToken,
      socialAccount.refreshToken || undefined,
      new Date()
    );
  }

  async getQueueStatus(queueName?: string) {
    if (queueName && queueName !== 'post-queue') {
      return { status: 'unknown', message: 'Queue not found' };
    }

    return await getQueueStatus();
  }

  async retryFailedJob(jobId: string) {
    await retryFailedJob(jobId);
  }

  async cleanup() {
    await cleanupOldJobs();
  }

  async close() {
    try {
      await postWorker.close();
      await postQueue.close();
      logInfo('Queue manager closed successfully');
    } catch (error) {
      logError('Error closing queue manager:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const queueManager = new QueueManager();

// Also export the individual queue functions for direct access
export {
  postQueue,
  postWorker,
  schedulePost,
  cancelScheduledPost,
  getQueueStatus,
  retryFailedJob,
  cleanupOldJobs
};