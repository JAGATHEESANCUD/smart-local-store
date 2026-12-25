import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    integrations: {
      supabase: isSupabaseConfigured(),
      pixabay: Boolean(
        process.env.PIXABAY_API_KEY && process.env.PIXABAY_API_KEY !== 'your-pixabay-api-key'
      ),
      unsplash: Boolean(
        process.env.UNSPLASH_ACCESS_KEY &&
          process.env.UNSPLASH_ACCESS_KEY !== 'your-unsplash-access-key'
      ),
      openFoodFacts: true,
      leafletMaps: true,
    },
    mode: isSupabaseConfigured() ? 'live' : 'demo',
  });
}
