import axios from 'axios';
import crypto from 'crypto';
import { appConfig } from '@/lib/config';
import { logError, logInfo } from '@/lib/utils/logger';

interface TwitterUser {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string;
}

interface TwitterTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type: string;
  scope?: string;
}

export class TwitterOAuthProvider {
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;

  constructor() {
    this.clientId = appConfig.socialAuth.twitter.clientId;
    this.clientSecret = appConfig.socialAuth.twitter.clientSecret;
    this.redirectUri = appConfig.socialAuth.twitter.callbackUrl;
  }

  generatePKCEChallenge(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');
    
    return { codeVerifier, codeChallenge };
  }

  getAuthorizationUrl(state: string, codeChallenge: string): string {
    const baseUrl = 'https://twitter.com/oauth/authorize';
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: 'tweet.read users.read tweet.write offline.access',
      state: state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return `${baseUrl}?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string, codeVerifier: string): Promise<TwitterTokenResponse> {
    try {
      const tokenUrl = 'https://api.twitter.com/2/oauth2/token';
      
      const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(tokenUrl, {
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: this.redirectUri,
        code_verifier: codeVerifier,
      }, {
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      logInfo('Twitter OAuth token exchange successful');
      
      return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        expires_in: response.data.expires_in,
        token_type: response.data.token_type,
        scope: response.data.scope,
      };
    } catch (error) {
      logError('Twitter OAuth token exchange failed:', error);
      throw new Error('Failed to exchange authorization code for access token');
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<TwitterTokenResponse> {
    try {
      const tokenUrl = 'https://api.twitter.com/2/oauth2/token';
      
      const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post(tokenUrl, {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }, {
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      logInfo('Twitter OAuth token refresh successful');
      
      return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token || refreshToken,
        expires_in: response.data.expires_in,
        token_type: response.data.token_type,
        scope: response.data.scope,
      };
    } catch (error) {
      logError('Twitter OAuth token refresh failed:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  async getUserInfo(accessToken: string): Promise<TwitterUser> {
    try {
      const response = await axios.get('https://api.twitter.com/2/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
        params: {
          'user.fields': 'id,name,username,profile_image_url',
        },
      });

      const userData = response.data.data;
      
      return {
        id: userData.id,
        name: userData.name,
        username: userData.username,
        profile_image_url: userData.profile_image_url,
      };
    } catch (error) {
      logError('Twitter user info fetch failed:', error);
      throw new Error('Failed to fetch user information');
    }
  }

  async postTweet(accessToken: string, content: string): Promise<{ id: string; url: string }> {
    try {
      const response = await axios.post('https://api.twitter.com/2/tweets', {
        text: content,
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const tweetId = response.data.data.id;
      
      logInfo(`Tweet posted successfully: ${tweetId}`);
      
      return {
        id: tweetId,
        url: `https://twitter.com/i/status/${tweetId}`,
      };
    } catch (error) {
      logError('Twitter post creation failed:', error);
      throw new Error('Failed to create tweet');
    }
  }

  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await axios.get('https://api.twitter.com/2/users/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      return true;
    } catch (error) {
      logError('Twitter token validation failed:', error);
      return false;
    }
  }

  getTokenExpiryDate(expiresIn: number): Date {
    return new Date(Date.now() + expiresIn * 1000);
  }

  // Helper method to get authorization URL with PKCE
  getAuthorizationUrlWithPKCE(state: string): { url: string; codeVerifier: string } {
    const { codeVerifier, codeChallenge } = this.generatePKCEChallenge();
    const url = this.getAuthorizationUrl(state, codeChallenge);
    
    return { url, codeVerifier };
  }
}

export default TwitterOAuthProvider;