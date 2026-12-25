import { NextRequest, NextResponse } from 'next/server';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/seed-data';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() || 'fresh grocery';
  const apiKey = process.env.PIXABAY_API_KEY;

  if (!apiKey || apiKey === 'your-pixabay-api-key') {
    return NextResponse.json({
      source: 'fallback',
      configured: false,
      images: [
        {
          id: 'fallback',
          url: FALLBACK_PRODUCT_IMAGE,
          previewUrl: FALLBACK_PRODUCT_IMAGE,
          tags: query,
        },
      ],
    });
  }

  try {
    const url = new URL('https://pixabay.com/api/');
    url.searchParams.set('key', apiKey);
    url.searchParams.set('q', query.slice(0, 100));
    url.searchParams.set('image_type', 'photo');
    url.searchParams.set('safesearch', 'true');
    url.searchParams.set('per_page', '8');

    const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
    if (!res.ok) {
      throw new Error(`Pixabay responded with ${res.status}`);
    }
    const data = await res.json();
    const images = (data.hits || []).map(
      (hit: { id: number; webformatURL: string; previewURL: string; tags: string }) => ({
        id: String(hit.id),
        url: hit.webformatURL,
        previewUrl: hit.previewURL,
        tags: hit.tags,
      })
    );

    return NextResponse.json({
      source: 'pixabay',
      configured: true,
      images: images.length > 0 ? images : [{ id: 'fallback', url: FALLBACK_PRODUCT_IMAGE, previewUrl: FALLBACK_PRODUCT_IMAGE, tags: query }],
    });
  } catch (error) {
    console.error('Pixabay fetch error:', error);
    return NextResponse.json({
      source: 'fallback',
      configured: true,
      error: 'Unable to fetch images from Pixabay right now.',
      images: [{ id: 'fallback', url: FALLBACK_PRODUCT_IMAGE, previewUrl: FALLBACK_PRODUCT_IMAGE, tags: query }],
    });
  }
}
