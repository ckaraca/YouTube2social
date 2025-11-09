import { OpenAI } from 'openai';
import { appConfig } from '@/lib/config';
import { Platform } from '@prisma/client';

const openai = new OpenAI({
  apiKey: appConfig.openaiApiKey,
});

export interface GeneratedContent {
  twitter: string;
  linkedin: string;
  instagram: string;
  hashtags: string[];
}

export async function generateContent(
  transcript: string,
  platforms: string[],
  tone: string
): Promise<GeneratedContent> {
  try {
    const prompt = `Generate social media content for the following transcript:
    
Transcript: ${transcript.substring(0, 2000)}...
    
Platforms: ${platforms.join(', ')}
Tone: ${tone}

Please provide:
1. A Twitter post (max 280 characters)
2. A LinkedIn post (professional summary)
3. An Instagram post with hashtags
4. Relevant hashtags

Format as JSON with keys: twitter, linkedin, instagram, hashtags`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No content generated');
    }

    // Parse the response or return default content
    try {
      return JSON.parse(content);
    } catch {
      return {
        twitter: `Check out this amazing content! ${transcript.substring(0, 100)}...`,
        linkedin: `Here's a professional summary of this content: ${transcript.substring(0, 200)}...`,
        instagram: `Amazing content! ${transcript.substring(0, 150)}...`,
        hashtags: ['#content', '#video', '#socialmedia']
      };
    }
  } catch (error) {
    console.error('Error generating content:', error);
    
    // Return fallback content
    return {
      twitter: `Check out this amazing content! ${transcript.substring(0, 100)}...`,
      linkedin: `Here's a professional summary of this content: ${transcript.substring(0, 200)}...`,
      instagram: `Amazing content! ${transcript.substring(0, 150)}...`,
      hashtags: ['#content', '#video', '#socialmedia']
    };
  }
}

export async function generatePlatformContent(
  transcript: string,
  platform: string,
  tone: string
): Promise<string> {
  const content = await generateContent(transcript, [platform], tone);
  
  switch (platform.toLowerCase()) {
    case 'twitter':
      return content.twitter;
    case 'linkedin':
      return content.linkedin;
    case 'instagram':
      return content.instagram;
    default:
      return content.twitter;
  }
}