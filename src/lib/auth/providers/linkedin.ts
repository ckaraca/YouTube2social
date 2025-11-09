import axios from 'axios';
import crypto from 'crypto';
import { appConfig } from '@/lib/config';
import { logError, logInfo } from '@/lib/utils/logger';

interface LinkedInUser {
  id: string;
  localizedFirstName: string;
  localizedLastName: string;
  vanityName?: string;
  profilePicture?: {
    displayImage: string;
  };
}

interface LinkedInTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type: string;
  scope?: string;
}

export class LinkedInOAuthProvider {
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;

  constructor() {
    this.clientId = appConfig.socialAuth.linkedin.clientId;
    this.clientSecret = appConfig.socialAuth.linkedin.clientSecret;
    this.redirectUri = appConfig.socialAuth.linkedin.callbackUrl;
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
    const baseUrl = 'https://www.linkedin.com/oauth/v2/authorization';
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: 'r_liteprofile w_member_social',
      state: state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return `${baseUrl}?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string, codeVerifier: string): Promise<LinkedInTokenResponse> {
    try {
      const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
      
      const response = await axios.post(tokenUrl, {
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: this.redirectUri,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code_verifier: codeVerifier,
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      logInfo('LinkedIn OAuth token exchange successful');
      
      return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        expires_in: response.data.expires_in,
        token_type: response.data.token_type,
        scope: response.data.scope,
      };
    } catch (error) {
      logError('LinkedIn OAuth token exchange failed:', error);
      throw new Error('Failed to exchange authorization code for access token');
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<LinkedInTokenResponse> {
    try {
      const tokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
      
      const response = await axios.post(tokenUrl, {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      logInfo('LinkedIn OAuth token refresh successful');
      
      return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token || refreshToken,
        expires_in: response.data.expires_in,
        token_type: response.data.token_type,
        scope: response.data.scope,
      };
    } catch (error) {
      logError('LinkedIn OAuth token refresh failed:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  async getUserInfo(accessToken: string): Promise<LinkedInUser> {
    try {
      const response = await axios.get('https://api.linkedin.com/v2/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      const userData = response.data;
      
      return {
        id: userData.id,
        localizedFirstName: userData.localizedFirstName,
        localizedLastName: userData.localizedLastName,
        vanityName: userData.vanityName,
      };
    } catch (error) {
      logError('LinkedIn user info fetch failed:', error);
      throw new Error('Failed to fetch user information');
    }
  }

  async postShare(accessToken: string, content: string): Promise<{ id: string; url: string }> {
    try {
      const response = await axios.post('https://api.linkedin.com/v2/shares', {
        owner: 'urn:li:person:me',
        text: {
          text: content,
        },
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
      });

      const shareId = response.data.id;
      
      logInfo(`LinkedIn share posted successfully: ${shareId}`);
      
      return {
        id: shareId,
        url: `https://www.linkedin.com/feed/update/${shareId}`,
      };
    } catch (error) {
      logError('LinkedIn share creation failed:', error);
      throw new Error('Failed to create LinkedIn share');
    }
  }

  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await axios.get('https://api.linkedin.com/v2/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      return true;
    } catch (error) {
      logError('LinkedIn token validation failed:', error);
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

export default LinkedInOAuthProvider;