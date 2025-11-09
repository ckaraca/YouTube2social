import { extractTranscript, extractTranscriptWithFallback } from '@/lib/youtube/transcript';
import { generateContent, generatePlatformContent } from '@/lib/ai/summarizer';

describe('YouTube Transcript Extraction', () => {
  describe('extractTranscript', () => {
    it('should extract transcript from valid YouTube URL', async () => {
      const result = await extractTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      
      expect(result).toHaveProperty('transcript');
      expect(result).toHaveProperty('title');
      expect(result.transcript).toBeTruthy();
      expect(result.title).toBeTruthy();
    });

    it('should handle invalid YouTube URL gracefully', async () => {
      const result = await extractTranscript('invalid-url');
      
      expect(result).toHaveProperty('transcript');
      expect(result).toHaveProperty('title');
      expect(result.transcript).toBeTruthy();
    });

    it('should return fallback content when extraction fails', async () => {
      const result = await extractTranscriptWithFallback('https://invalid-url.com');
      
      expect(result).toHaveProperty('transcript');
      expect(result).toHaveProperty('title');
      expect(result.transcript).toBeTruthy();
    });
  });
});

describe('AI Content Generation', () => {
  describe('generateContent', () => {
    it('should generate content for multiple platforms', async () => {
      const transcript = 'This is a test transcript about technology and innovation.';
      const platforms = ['twitter', 'linkedin', 'instagram'];
      const tone = 'professional';
      
      const result = await generateContent(transcript, platforms, tone);
      
      expect(result).toHaveProperty('twitter');
      expect(result).toHaveProperty('linkedin');
      expect(result).toHaveProperty('instagram');
      expect(result).toHaveProperty('hashtags');
      
      expect(result.twitter).toBeTruthy();
      expect(result.linkedin).toBeTruthy();
      expect(result.instagram).toBeTruthy();
      expect(Array.isArray(result.hashtags)).toBe(true);
    });

    it('should respect platform character limits', async () => {
      const transcript = 'This is a test transcript about technology and innovation.';
      const platforms = ['twitter'];
      const tone = 'casual';
      
      const result = await generateContent(transcript, platforms, tone);
      
      expect(result.twitter.length).toBeLessThanOrEqual(280);
    });

    it('should generate platform-specific content', async () => {
      const transcript = 'This is a test transcript about technology and innovation.';
      const platform = 'linkedin';
      const tone = 'professional';
      
      const result = await generatePlatformContent(transcript, platform, tone);
      
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });
  });
});

describe('Content Quality', () => {
  it('should generate engaging content for different tones', async () => {
    const transcript = 'Machine learning is transforming how we approach problem-solving in technology.';
    const tones = ['professional', 'educational', 'casual', 'inspirational'];
    
    for (const tone of tones) {
      const result = await generateContent(transcript, ['twitter'], tone);
      
      expect(result.twitter).toBeTruthy();
      expect(result.twitter.length).toBeGreaterThan(50);
      expect(result.twitter.length).toBeLessThanOrEqual(280);
    }
  });

  it('should include relevant hashtags', async () => {
    const transcript = 'Artificial intelligence and machine learning are revolutionizing healthcare.';
    const result = await generateContent(transcript, ['instagram'], 'educational');
    
    expect(result.hashtags.length).toBeGreaterThan(0);
    expect(result.hashtags.some(tag => tag.toLowerCase().includes('ai') || tag.toLowerCase().includes('health'))).toBe(true);
  });
});