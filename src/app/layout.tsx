import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { AuthProvider } from '@/components/providers/AuthProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'YouTube2Social - AI-Powered Social Media Automation',
  description: 'Transform YouTube videos into engaging social media content using AI. Automate posting to Twitter, LinkedIn, and Instagram.',
  keywords: 'YouTube, social media, automation, AI, content creation, Twitter, LinkedIn, Instagram',
  authors: [{ name: 'YouTube2Social Team' }],
  openGraph: {
    title: 'YouTube2Social - AI-Powered Social Media Automation',
    description: 'Transform YouTube videos into engaging social media content using AI.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}