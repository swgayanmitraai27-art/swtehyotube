import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const viewport: Viewport = {
  themeColor: '#e11d48',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://swgayanbhumi.in'),
  title: {
    default: 'SW OmniVerse — Software & Mobile Application Development Company',
    template: '%s | SW OmniVerse',
  },
  description:
    'SW OmniVerse is a software and mobile application development company building modern mobile apps, cloud software, and AI-powered creator automation tools.',
  keywords: [
    'SW OmniVerse',
    'Software Development Company',
    'Mobile Application Development Company',
    'YouTube AI Auto Reply',
    'YouTube AI Comment Responder',
    'Auto reply to YouTube comments AI',
    'YouTube Auto Comment Mention tool',
    'Hinglish AI YouTube reply tool',
    'Google Gemma 4 AI YouTube automation',
    'YouTube toxic comment auto delete tool',
    'EdTech YouTube comment manager',
    'swgayanbhumi',
  ],
  authors: [{ name: 'SW OmniVerse Team', url: 'https://swgayanbhumi.in' }],
  creator: 'SW OmniVerse',
  publisher: 'SW OmniVerse',
  applicationName: 'SW OmniVerse',
  category: 'Technology & Software Development',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://swgayanbhumi.in',
  },
  openGraph: {
    title: 'SW OmniVerse — Software & Mobile Application Development Company',
    description:
      'SW OmniVerse is a software and mobile application development company building mobile applications, cloud platforms, and AI-powered creator tools.',
    url: 'https://swgayanbhumi.in',
    siteName: 'SW OmniVerse',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://swgayanbhumi.in/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SW OmniVerse — Software & Mobile Application Development Company',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SW OmniVerse — Software & Mobile Application Development Company',
    description:
      'SW OmniVerse is a software and mobile application development company building mobile apps and AI automation software.',
    images: ['https://swgayanbhumi.in/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
  verification: {
    google: 'google-site-verification-placeholder',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'SW OmniVerse — Software & AI Automation Platform',
        operatingSystem: 'All Web Browsers, Android',
        applicationCategory: 'BusinessApplication',
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          reviewCount: '148',
        },
        offers: {
          '@type': 'Offer',
          price: '39',
          priceCurrency: 'USD',
          priceValidUntil: '2027-12-31',
          availability: 'https://schema.org/InStock',
        },
        description:
          'SW OmniVerse is a software and mobile application development company building mobile applications and AI-powered creator automation tools.',
        url: 'https://swgayanbhumi.in',
      },
      {
        '@type': 'Organization',
        name: 'SW OmniVerse',
        description: 'SW OmniVerse is a software and mobile application development company.',
        url: 'https://swgayanbhumi.in',
        logo: 'https://swgayanbhumi.in/logo.png',
        email: 'SAMSHERMAURYA9935@GMAIL.COM',
        telephone: '+91-9935259374',
        address: {
          '@type': 'PostalAddress',
          streetAddress: '85, AMA DARVESHPUR, RAMNAGAR',
          addressLocality: 'AMBEDKAR NAGAR',
          addressRegion: 'UTTAR PRADESH',
          postalCode: '224181',
          addressCountry: 'IN',
        },
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+91-9935259374',
          email: 'SAMSHERMAURYA9935@GMAIL.COM',
          contactType: 'customer support',
          areaServed: 'IN',
          availableLanguage: ['Hindi', 'English'],
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is SW OmniVerse?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'SW OmniVerse is a software and mobile application development company that also builds AI-powered SaaS tools to automatically reply to YouTube comments, tag viewers with @mentions, promote app download links, and delete toxic comments 24/7.',
            },
          },
          {
            '@type': 'Question',
            name: 'Does it support Hinglish and Indian regional languages?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes! It natively understands and generates replies in Hinglish, Hindi, Bengali, Gujarati, Marathi, Tamil, Telugu, Bhojpuri, Punjabi, Urdu, and 140+ international languages.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does the BYOK Multi-Project Quota work?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Users can connect their own Google Cloud Project API Keys to get dedicated 10,000 to 30,000 daily quota units (6,000 to 18,000 comment replies per month) with zero server rate limits.',
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="bg-zinc-950 text-zinc-100 min-h-screen antialiased selection:bg-rose-500 selection:text-white">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
