import { generateContent } from '../summarizer';
import OpenAI from 'openai';

// Mock the OpenAI module
jest.mock('openai', () => {
  return {
    OpenAI: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn(),
        },
      },
    })),
  };
});

describe('AI Content Generation', () => {
  let mockOpenAI: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockOpenAI = new OpenAI();
  });

  it('should generate content for multiple platforms', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              twitter: ['Thread 1', 'Thread 2', 'Thread 3'],
              linkedin: 'Professional LinkedIn post content',
              instagram: 'Instagram caption with emojis ✨',
              hashtags: ['#AI', '#Technology', '#Innovation'],
            }),
          },
        },
      ],
      usage: {
        prompt_tokens: 100,
        completion_tokens: 200,
        total_tokens: 300,
      },
    };

    mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

    const transcript = 'This is a test transcript about artificial intelligence and its impact on society.';
    const platforms = ['twitter', 'linkedin', 'instagram'];
    const tone = 'professional';

    const result = await generateContent(transcript, platforms, tone);

    expect(result).toEqual({
      twitter: ['Thread 1', 'Thread 2', 'Thread 3'],
      linkedin: 'Professional LinkedIn post content',
      instagram: 'Instagram caption with emojis ✨',
      hashtags: ['#AI', '#Technology', '#Innovation'],
    });

    expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith({
      model: 'gpt-4',
      messages: expect.any(Array),
      max_tokens: 1000,
      temperature: 0.7,
    });
  });

  it('should handle different tones', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              twitter: ['Casual tweet'],
              linkedin: 'Casual LinkedIn post',
              instagram: 'Casual Instagram post',
              hashtags: ['#casual'],
            }),
          },
        },
      ],
    };

    mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

    const transcript = 'Test transcript';
    const platforms = ['twitter'];
    const tone = 'casual';

    await generateContent(transcript, platforms, tone);

    const callArgs = mockOpenAI.chat.completions.create.mock.calls[0][0];
    expect(callArgs.messages[0].content).toContain('casual tone');
  });

  it('should handle API errors gracefully', async () => {
    mockOpenAI.chat.completions.create.mockRejectedValue(
      new Error('API rate limit exceeded')
    );

    const transcript = 'Test transcript';
    const platforms = ['twitter'];
    const tone = 'professional';

    await expect(generateContent(transcript, platforms, tone)).rejects.toThrow(
      'API rate limit exceeded'
    );
  });

  it('should use fallback model when primary fails', async () => {
    // First call fails
    mockOpenAI.chat.completions.create
      .mockRejectedValueOnce(new Error('Primary model unavailable'))
      .mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                twitter: ['Fallback content'],
                hashtags: ['#fallback'],
              }),
            },
          },
        ],
      });

    const transcript = 'Test transcript';
    const platforms = ['twitter'];
    const tone = 'professional';

    const result = await generateContent(transcript, platforms, tone);

    expect(result.twitter).toEqual(['Fallback content']);
    expect(mockOpenAI.chat.completions.create).toHaveBeenCalledTimes(2);
  });

  it('should respect platform-specific constraints', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({
              twitter: ['Short tweet within limit'],
              linkedin: 'Professional content under 3000 characters',
              instagram: 'Instagram post with emojis and hashtags',
              hashtags: ['#test', '#ai', '#tech'],
            }),
          },
        },
      ],
    };

    mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

    const transcript = 'Test transcript';
    const platforms = ['twitter', 'linkedin', 'instagram'];
    const tone = 'professional';

    const result = await generateContent(transcript, platforms, tone);

    // Verify Twitter content is within character limit
    if (Array.isArray(result.twitter)) {
      result.twitter.forEach((tweet: string) => {
        expect(tweet.length).toBeLessThanOrEqual(280);
      });
    }

    // Verify LinkedIn content is reasonable
    expect(result.linkedin.length).toBeLessThanOrEqual(3000);

    // Verify Instagram content
    expect(result.instagram.length).toBeGreaterThan(0);
    expect(result.hashtags.length).toBeGreaterThan(0);
  });

  it('should handle invalid JSON response', async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: 'Invalid JSON response',
          },
        },
      ],
    };

    mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

    const transcript = 'Test transcript';
    const platforms = ['twitter'];
    const tone = 'professional';

    await expect(generateContent(transcript, platforms, tone)).rejects.toThrow();
  });
});