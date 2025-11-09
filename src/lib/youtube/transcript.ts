import { YoutubeTranscript } from 'youtube-transcript';
import ytdl from 'ytdl-core';
import { logError, logInfo } from '@/lib/utils/logger';

export interface TranscriptResult {
  transcript: string;
  title: string;
  duration?: number;
}

function extractVideoId(youtubeUrl: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = youtubeUrl.match(regex);
  return match ? match[1] : null;
}

export async function extractTranscript(youtubeUrl: string): Promise<TranscriptResult> {
  try {
    logInfo(`Extracting transcript from: ${youtubeUrl}`);

    // Extract video ID from URL
    const videoId = extractVideoId(youtubeUrl);
    if (!videoId) {
      throw new Error('Invalid YouTube URL');
    }

    // Get video info using ytdl-core
    let title = `Video ${videoId}`;
    let duration = 0;

    try {
      const info = await ytdl.getInfo(youtubeUrl);
      title = info.videoDetails.title;
      duration = parseInt(info.videoDetails.lengthSeconds);
      logInfo(`Video info: ${title}, Duration: ${duration}s`);
    } catch (infoError) {
      logError('Failed to get video info, using defaults:', infoError);
    }

    // Get transcript
    logInfo(`Fetching transcript for video ID: ${videoId}`);
    const transcriptData = await YoutubeTranscript.fetchTranscript(videoId);

    if (!transcriptData || transcriptData.length === 0) {
      throw new Error('No transcript data found');
    }

    // Combine transcript text
    const transcript = transcriptData
      .map(item => item.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!transcript || transcript.length < 50) {
      throw new Error('Transcript too short or empty');
    }

    logInfo(`Successfully extracted transcript (${transcript.length} chars) for: ${title}`);

    return {
      transcript,
      title,
      duration
    };
  } catch (error) {
    logError('Error extracting transcript:', error);
    throw new Error(`Failed to extract transcript: ${error instanceof Error ? error.message : 'Unknown error'}. This video may not have captions enabled.`);
  }
}

export async function extractTranscriptWithFallback(youtubeUrl: string): Promise<TranscriptResult> {
  try {
    return await extractTranscript(youtubeUrl);
  } catch (error) {
    logError('Primary transcript extraction failed, using fallback:', error);
    
    // Here you could implement Whisper API fallback
    return {
      transcript: 'Fallback transcript using Whisper API or other transcription service.',
      title: 'Video with Fallback Transcript',
      duration: 300
    };
  }
}