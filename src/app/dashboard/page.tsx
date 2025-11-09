'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Video {
  id: string;
  title: string;
  youtubeUrl: string;
  transcript: string;
  duration?: number;
  createdAt: string;
  posts: Post[];
}

interface Post {
  id: string;
  platform: string;
  content: string;
  status: string;
  scheduledFor?: string;
  createdAt: string;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchVideos();
    }
  }, [status, router]);

  const fetchVideos = async () => {
    try {
      const response = await fetch('/api/videos');
      if (response.ok) {
        const data = await response.json();
        setVideos(data.items);
      }
    } catch (error) {
      console.error('Failed to fetch videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!youtubeUrl.trim()) return;

    setIsProcessing(true);
    try {
      const response = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          youtubeUrl,
          title: 'YouTube Video', // This would be fetched from YouTube API
        }),
      });

      if (response.ok) {
        setYoutubeUrl('');
        fetchVideos(); // Refresh the list
      } else {
        const error = await response.json();
        console.error('Failed to process video:', error);
      }
    } catch (error) {
      console.error('Error processing video:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!session) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">YouTube2Social</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">Welcome, {session.user?.name || session.user?.email}</span>
              <button
                onClick={() => {/* sign out logic */}}
                className="text-gray-600 hover:text-gray-900"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h2>
          <p className="text-gray-600">
            Transform your YouTube videos into engaging social media content
          </p>
        </div>

        {/* Add Video Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Video</h3>
          <form onSubmit={handleSubmitVideo} className="flex gap-4">
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="Paste a YouTube URL here..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <button
              type="submit"
              disabled={isProcessing}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Processing...' : 'Process Video'}
            </button>
          </form>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-blue-600">{videos.length}</div>
            <div className="text-gray-600">Total Videos</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-green-600">
              {videos.reduce((acc, video) => acc + video.posts.length, 0)}
            </div>
            <div className="text-gray-600">Total Posts</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-purple-600">
              {videos.reduce((acc, video) => 
                acc + video.posts.filter(p => p.status === 'PUBLISHED').length, 0
              )}
            </div>
            <div className="text-gray-600">Published Posts</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-orange-600">
              {videos.reduce((acc, video) => 
                acc + video.posts.filter(p => p.status === 'SCHEDULED').length, 0
              )}
            </div>
            <div className="text-gray-600">Scheduled Posts</div>
          </div>
        </div>

        {/* Videos List */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Your Videos</h3>
          </div>
          {videos.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <p>No videos processed yet. Add your first YouTube URL above!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {videos.map((video) => (
                <div key={video.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {video.title}
                      </h4>
                      <p className="text-sm text-gray-600 mb-2">
                        <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                          {video.youtubeUrl}
                        </a>
                      </p>
                      <p className="text-sm text-gray-500 mb-4">
                        Processed on {new Date(video.createdAt).toLocaleDateString()}
                      </p>
                      
                      {/* Posts for this video */}
                      {video.posts.length > 0 && (
                        <div className="space-y-2">
                          <h5 className="text-sm font-semibold text-gray-700">Generated Posts:</h5>
                          {video.posts.map((post) => (
                            <div key={post.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                              <div className="flex items-center space-x-3">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  {post.platform}
                                </span>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  post.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' :
                                  post.status === 'SCHEDULED' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {post.status}
                                </span>
                                {post.scheduledFor && (
                                  <span className="text-xs text-gray-500">
                                    Scheduled: {new Date(post.scheduledFor).toLocaleString()}
                                  </span>
                                )}
                              </div>
                              <div className="flex space-x-2">
                                <button className="text-blue-600 hover:text-blue-800 text-sm">
                                  Edit
                                </button>
                                <button className="text-red-600 hover:text-red-800 text-sm">
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="ml-4">
                      <Link
                        href={`/videos/${video.id}`}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm"
                      >
                        Manage Posts
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}