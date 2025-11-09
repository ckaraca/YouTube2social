import NextAuth, { NextAuthOptions } from 'next-auth';
import { appConfig } from '@/lib/config';
import { logInfo, logError } from '@/lib/utils/logger';
import TwitterOAuthProvider from '@/lib/auth/providers/twitter';
import LinkedInOAuthProvider from '@/lib/auth/providers/linkedin';

// Create provider instances
const twitterProvider = new TwitterOAuthProvider();
const linkedInProvider = new LinkedInOAuthProvider();

export const authOptions: NextAuthOptions = {
  providers: [
    // Twitter OAuth 2.0 with PKCE
    {
      id: 'twitter',
      name: 'Twitter',
      type: 'oauth',
      version: '2.0',
      authorization: {
        url: 'https://twitter.com/oauth/authorize',
        params: { 
          scope: 'tweet.read users.read tweet.write offline.access',
          response_type: 'code',
          code_challenge_method: 'S256'
        }
      },
      token: {
        url: 'https://api.twitter.com/2/oauth2/token',
        params: { 
          grant_type: 'authorization_code',
          client_id: appConfig.socialAuth.twitter.clientId,
          client_secret: appConfig.socialAuth.twitter.clientSecret
        }
      },
      userinfo: 'https://api.twitter.com/2/users/me',
      clientId: appConfig.socialAuth.twitter.clientId,
      clientSecret: appConfig.socialAuth.twitter.clientSecret,
      profile(profile: any) {
        return {
          id: profile.data.id,
          name: profile.data.name,
          email: profile.data.username + '@twitter.com',
          image: profile.data.profile_image_url,
          username: profile.data.username,
          provider: 'twitter',
        };
      },
    },
    // LinkedIn OAuth 2.0 with PKCE
    {
      id: 'linkedin',
      name: 'LinkedIn',
      type: 'oauth',
      version: '2.0',
      authorization: {
        url: 'https://www.linkedin.com/oauth/v2/authorization',
        params: { 
          scope: 'r_liteprofile w_member_social',
          response_type: 'code',
          code_challenge_method: 'S256'
        }
      },
      token: {
        url: 'https://www.linkedin.com/oauth/v2/accessToken',
        params: { 
          grant_type: 'authorization_code',
          client_id: appConfig.socialAuth.linkedin.clientId,
          client_secret: appConfig.socialAuth.linkedin.clientSecret
        }
      },
      userinfo: 'https://api.linkedin.com/v2/me',
      clientId: appConfig.socialAuth.linkedin.clientId,
      clientSecret: appConfig.socialAuth.linkedin.clientSecret,
      profile(profile: any) {
        return {
          id: profile.id,
          name: `${profile.localizedFirstName} ${profile.localizedLastName}`,
          email: profile.localizedFirstName + '@linkedin.com',
          provider: 'linkedin',
          linkedinId: profile.id,
        };
      },
    },
    // Facebook/Instagram OAuth 2.0
    {
      id: 'facebook',
      name: 'Facebook',
      type: 'oauth',
      version: '2.0',
      authorization: {
        url: 'https://www.facebook.com/dialog/oauth',
        params: { scope: 'pages_manage_posts instagram_basic instagram_content_publish' }
      },
      token: 'https://graph.facebook.com/oauth/access_token',
      userinfo: 'https://graph.facebook.com/me',
      clientId: appConfig.socialAuth.facebook.clientId,
      clientSecret: appConfig.socialAuth.facebook.clientSecret,
      profile(profile: any) {
        return {
          id: profile.id,
          name: profile.name,
          email: profile.id + '@facebook.com',
          provider: 'facebook',
        };
      },
    },
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.provider = account.provider;
        token.providerAccountId = account.providerAccountId;
        
        // Store additional provider-specific data
        if (account.provider === 'twitter' && (profile as any).username) {
          token.twitterUsername = (profile as any).username;
        } else if (account.provider === 'linkedin' && (profile as any).id) {
          token.linkedinId = (profile as any).id;
        }
      }
      
      return token;
    },
    async session({ session, token }) {
      return {
        ...session,
        accessToken: token.accessToken,
        refreshToken: token.refreshToken,
        provider: token.provider,
        providerAccountId: token.providerAccountId,
        twitterUsername: token.twitterUsername,
        linkedinId: token.linkedinId,
      };
    },
    async signIn({ user, account, profile }) {
      try {
        logInfo(`User ${user.email} signed in with ${account?.provider}`);
        return true;
      } catch (error) {
        logError('Sign in callback error:', error);
        return false;
      }
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
  },
  secret: appConfig.nextAuthSecret,
};

export default NextAuth(authOptions);