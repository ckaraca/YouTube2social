import { Platform, PostStatus } from '@prisma/client';
import { logError, logInfo, logSocialApi } from '@/lib/utils/logger';
import TwitterOAuthProvider from '@/lib/auth/providers/twitter';
import LinkedInOAuthProvider from '@/lib/auth/providers/linkedin';
import { decrypt } from '../utils/crypto';

// Create provider instances
const twitterProvider = new TwitterOAuthProvider();
const linkedInProvider = new LinkedInOAuthProvider();

export interface PublishResult {
  success: boolean;
  platform: Platform;
  postId: string;
  postUrl: string;
  publishedAt: Date;
  error?: string;
}

export async function publishToSocialMedia(
  platform: Platform,
  content: string,
  accessToken: string,
  refreshToken?: string
): Promise<PublishResult> {
  try {
    // Decrypt the access token
    const decryptedToken = decrypt(accessToken);
    
    logInfo(`Publishing to ${platform}`);
    
    switch (platform) {
      case Platform.TWITTER:
        return await publishToTwitter(decryptedToken, content);
        
      case Platform.LINKEDIN:
        return await publishToLinkedIn(decryptedToken, content);
        
      case Platform.INSTAGRAM:
        return await publishToInstagram(decryptedToken, content);
        
      case Platform.FACEBOOK:
        return await publishToFacebook(decryptedToken, content);
        
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  } catch (error) {
    logError(`Failed to publish to ${platform}:`, error);
    
    // Handle token refresh if needed
    if (refreshToken && error instanceof Error && error.message.includes('401')) {
      logInfo(`Attempting token refresh for ${platform}`);
      try {
        const refreshedToken = await refreshPlatformToken(platform, refreshToken);
        if (refreshedToken) {
          return await publishToSocialMedia(platform, content, refreshedToken);
        }
      } catch (refreshError) {
        logError(`Token refresh failed for ${platform}:`, refreshError);
      }
    }
    
    throw error;
  }
}

async function publishToTwitter(accessToken: string, content: string): Promise<PublishResult> {
  try {
    // Validate token first
    const isValid = await twitterProvider.validateToken(accessToken);
    if (!isValid) {
      throw new Error('Twitter access token is invalid');
    }
    
    // Post the tweet
    const result = await twitterProvider.postTweet(accessToken, content);
    
    logSocialApi('Twitter', 'postTweet', 'success');
    
    return {
      success: true,
      platform: Platform.TWITTER,
      postId: result.id,
      postUrl: result.url,
      publishedAt: new Date(),
    };
  } catch (error) {
    logSocialApi('Twitter', 'postTweet', 'failed', error);
    throw error;
  }
}

async function publishToLinkedIn(accessToken: string, content: string): Promise<PublishResult> {
  try {
    // Validate token first
    const isValid = await linkedInProvider.validateToken(accessToken);
    if (!isValid) {
      throw new Error('LinkedIn access token is invalid');
    }
    
    // Post the share
    const result = await linkedInProvider.postShare(accessToken, content);
    
    logSocialApi('LinkedIn', 'postShare', 'success');
    
    return {
      success: true,
      platform: Platform.LINKEDIN,
      postId: result.id,
      postUrl: result.url,
      publishedAt: new Date(),
    };
  } catch (error) {
    logSocialApi('LinkedIn', 'postShare', 'failed', error);
    throw error;
  }
}

async function publishToInstagram(accessToken: string, content: string): Promise<PublishResult> {
  try {
    // Instagram Basic Display API for posting
    // Note: This requires Facebook Graph API integration
    const response = await fetch('https://graph.facebook.com/v18.0/me/media', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caption: content,
        media_type: 'TEXT',
      }),
    });

    if (!response.ok) {
      throw new Error(`Instagram API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    logSocialApi('Instagram', 'postMedia', 'success');
    
    return {
      success: true,
      platform: Platform.INSTAGRAM,
      postId: data.id,
      postUrl: `https://www.instagram.com/p/${data.id}/`,
      publishedAt: new Date(),
    };
  } catch (error) {
    logSocialApi('Instagram', 'postMedia', 'failed', error);
    throw error;
  }
}

async function publishToFacebook(accessToken: string, content: string): Promise<PublishResult> {
  try {
    // Facebook Graph API for posting
    const response = await fetch('https://graph.facebook.com/me/feed', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: content,
      }),
    });

    if (!response.ok) {
      throw new Error(`Facebook API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    logSocialApi('Facebook', 'postFeed', 'success');
    
    return {
      success: true,
      platform: Platform.FACEBOOK,
      postId: data.id,
      postUrl: `https://facebook.com/${data.id}`,
      publishedAt: new Date(),
    };
  } catch (error) {
    logSocialApi('Facebook', 'postFeed', 'failed', error);
    throw error;
  }
}

async function refreshPlatformToken(platform: Platform, refreshToken: string): Promise<string | null> {
  try {
    const decryptedRefreshToken = decrypt(refreshToken);
    
    switch (platform) {
      case Platform.TWITTER:
        const twitterTokens = await twitterProvider.refreshAccessToken(decryptedRefreshToken);
        return twitterTokens.access_token;
        
      case Platform.LINKEDIN:
        const linkedInTokens = await linkedInProvider.refreshAccessToken(decryptedRefreshToken);
        return linkedInTokens.access_token;
        
      default:
        logInfo(`Token refresh not implemented for ${platform}`);
        return null;
    }
  } catch (error) {
    logError(`Token refresh failed for ${platform}:`, error);
    return null;
  }
}

export async function validateSocialMediaCredentials(
  platform: Platform,
  accessToken: string
): Promise<boolean> {
  try {
    const decryptedToken = decrypt(accessToken);
    
    switch (platform) {
      case Platform.TWITTER:
        return await twitterProvider.validateToken(decryptedToken);
        
      case Platform.LINKEDIN:
        return await linkedInProvider.validateToken(decryptedToken);
        
      case Platform.INSTAGRAM:
      case Platform.FACEBOOK:
        // Basic validation for Facebook/Instagram
        const response = await fetch('https://graph.facebook.com/me', {
          headers: {
            'Authorization': `Bearer ${decryptedToken}`,
          },
        });
        return response.ok;
        
      default:
        return false;
    }
  } catch (error) {
    logError(`Credential validation failed for ${platform}:`, error);
    return false;
  }
}

export async function getSocialMediaUserInfo(
  platform: Platform,
  accessToken: string
): Promise<any> {
  try {
    const decryptedToken = decrypt(accessToken);
    
    switch (platform) {
      case Platform.TWITTER:
        return await twitterProvider.getUserInfo(decryptedToken);
        
      case Platform.LINKEDIN:
        return await linkedInProvider.getUserInfo(decryptedToken);
        
      default:
        throw new Error(`User info not supported for ${platform}`);
    }
  } catch (error) {
    logError(`Failed to get user info for ${platform}:`, error);
    throw error;
  }
}