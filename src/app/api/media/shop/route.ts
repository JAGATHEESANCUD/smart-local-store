import { NextRequest, NextResponse } from 'next/server';
import { FALLBACK_SHOP_IMAGE } from '@/lib/seed-data';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() || 'grocery store interior';
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!accessKey || accessKey === 'your-unsplash-access-key') {
    return NextResponse.json({
      source: 'fallback',
      configured: false,
      images: [
        {
          id: 'fallback',
          url: FALLBACK_SHOP_IMAGE,
          alt: query,
          credit: 'Unsplash fallback',
        },
      ],
    });
  }

  try {
    const url = new URL('https://api.unsplash.com/search/photos');
    url.searchParams.set('query', query.slice(0, 100));
    url.searchParams.set('per_page', '6');
    url.searchParams.set('orientation', 'landscape');

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Client-ID ${accessKey}` },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`Unsplash responded with ${res.status}`);
    }
    const data = await res.json();
    const images = (data.results || []).map(
      (item: {
        id: string;
        urls: { regular: string; small: string };
        alt_description: string | null;
        user: { name: string };
      }) => ({
        id: item.id,
        url: item.urls.regular,
        previewUrl: item.urls.small,
        alt: item.alt_description || query,
        credit: item.user?.name || 'Unsplash',
      })
    );

    return NextResponse.json({
      source: 'unsplash',
      configured: true,
      images:
        images.length > 0
          ? images
          : [{ id: 'fallback', url: FALLBACK_SHOP_IMAGE, alt: query, credit: 'Fallback' }],
    });
  } catch (error) {
    console.error('Unsplash fetch error:', error);
    return NextResponse.json({
      source: 'fallback',
      configured: true,
      error: 'Unable to fetch images from Unsplash right now.',
      images: [{ id: 'fallback', url: FALLBACK_SHOP_IMAGE, alt: query, credit: 'Fallback' }],
    });
  }
}
