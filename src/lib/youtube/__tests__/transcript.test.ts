import { extractTranscript } from '../transcript';
import { YoutubeTranscript } from 'youtube-transcript';

// Mock the youtube-transcript module
jest.mock('youtube-transcript', () => ({
  YoutubeTranscript: {
    fetchTranscript: jest.fn(),
  },
}));

describe('YouTube Transcript Extraction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should extract transcript successfully', async () => {
    const mockTranscript = [
      { text: 'Hello everyone', start: 0, duration: 2 },
      { text: 'Today we are discussing AI', start: 2, duration: 3 },
      { text: 'The future is bright', start: 5, duration: 2 },
    ];

    (YoutubeTranscript.fetchTranscript as jest.Mock).mockResolvedValue(mockTranscript);

    const result = await extractTranscript('https://youtube.com/watch?v=test123');

    expect(result).toEqual({
      transcript: 'Hello everyone. Today we are discussing AI. The future is bright.',
      title: expect.any(String),
      duration: expect.any(Number),
    });

    expect(YoutubeTranscript.fetchTranscript).toHaveBeenCalledWith('test123');
  });

  it('should handle transcript extraction errors', async () => {
    (YoutubeTranscript.fetchTranscript as jest.Mock).mockRejectedValue(
      new Error('Transcript not available')
    );

    await expect(extractTranscript('https://youtube.com/watch?v=test123')).rejects.toThrow(
      'Transcript not available'
    );
  });

  it('should clean transcript text properly', async () => {
    const mockTranscript = [
      { text: '  Hello   world  ', start: 0, duration: 2 },
      { text: 'This is a test', start: 2, duration: 3 },
      { text: '  Multiple   spaces  ', start: 5, duration: 2 },
    ];

    (YoutubeTranscript.fetchTranscript as jest.Mock).mockResolvedValue(mockTranscript);

    const result = await extractTranscript('https://youtube.com/watch?v=test123');

    expect(result.transcript).toBe(
      'Hello world. This is a test. Multiple spaces.'
    );
  });

  it('should handle empty transcript', async () => {
    (YoutubeTranscript.fetchTranscript as jest.Mock).mockResolvedValue([]);

    const result = await extractTranscript('https://youtube.com/watch?v=test123');

    expect(result.transcript).toBe('');
  });

  it('should extract video ID from different URL formats', async () => {
    const mockTranscript = [{ text: 'Test content', start: 0, duration: 2 }];
    (YoutubeTranscript.fetchTranscript as jest.Mock).mockResolvedValue(mockTranscript);

    const testUrls = [
      'https://www.youtube.com/watch?v=ABC123',
      'https://youtube.com/watch?v=ABC123',
      'https://youtu.be/ABC123',
      'https://www.youtube.com/embed/ABC123',
    ];

    for (const url of testUrls) {
      await extractTranscript(url);
      expect(YoutubeTranscript.fetchTranscript).toHaveBeenCalledWith('ABC123');
    }
  });
});