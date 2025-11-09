'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const response = await fetch(`/api/videos/${params.id}`);
        const data = await response.json();

        if (data.success) {
          setVideo(data.data.video);
        } else {
          setError(data.error || 'Failed to load video');
        }
      } catch (err) {
        setError('Failed to load video');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchVideo();
    }
  }, [params.id]);

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'twitter':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'linkedin':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'instagram':
        return 'bg-pink-100 text-pink-800 border-pink-300';
      case 'facebook':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Processing your video...</p>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">⚠️ {error}</div>
          <Link href="/" className="text-blue-600 hover:underline">
            Go back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Link href="/" className="text-2xl font-bold text-gray-900">
              YouTube2Social
            </Link>
            <Link
              href="/"
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Process Another Video
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-green-600 mr-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="text-green-800 font-medium">
              ✨ Video processed successfully! Here's your AI-generated content:
            </p>
          </div>
        </div>

        {/* Video Info */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{video.title}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span>📹 Duration: {Math.floor((video.duration || 0) / 60)} min</span>
            <span>•</span>
            <a
              href={video.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              View Original Video ↗
            </a>
          </div>
        </div>

        {/* Generated Posts */}
        <h2 className="text-xl font-bold text-gray-900 mb-4">Generated Social Media Posts</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {video.posts?.map((post: any) => (
            <div key={post.id} className="bg-white rounded-lg shadow-sm border overflow-hidden">
              {/* Platform Badge */}
              <div className={`px-4 py-3 border-b ${getPlatformColor(post.platform)}`}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold capitalize">{post.platform.toLowerCase()}</span>
                  <span className="text-xs px-2 py-1 bg-white rounded-full">
                    {post.content.length} chars
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <p className="text-gray-800 whitespace-pre-wrap text-sm leading-relaxed">
                  {post.content}
                </p>
              </div>

              {/* Actions */}
              <div className="px-4 py-3 bg-gray-50 border-t flex gap-2">
                <button
                  onClick={() => navigator.clipboard.writeText(post.content)}
                  className="flex-1 text-sm bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700 transition-colors"
                >
                  📋 Copy
                </button>
                <button
                  className="text-sm text-gray-600 px-3 py-2 border rounded hover:bg-gray-100 transition-colors"
                  onClick={() => alert('Edit feature coming soon!')}
                >
                  ✏️ Edit
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Transcript Section */}
        {video.transcript && (
          <div className="mt-8 bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">📝 Video Transcript</h3>
            <div className="bg-gray-50 rounded p-4 max-h-96 overflow-y-auto">
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {video.transcript}
              </p>
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Process Another Video
          </Link>
        </div>
      </div>
    </div>
  );
}
