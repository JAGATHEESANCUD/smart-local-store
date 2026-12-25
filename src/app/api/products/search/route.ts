import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const userAgent =
      process.env.OPEN_FOOD_FACTS_USER_AGENT || 'NearSave/1.0 (https://nearsave.local)';
    const url = new URL('https://world.openfoodfacts.org/cgi/search.pl');
    url.searchParams.set('search_terms', q);
    url.searchParams.set('search_simple', '1');
    url.searchParams.set('action', 'process');
    url.searchParams.set('json', '1');
    url.searchParams.set('page_size', '8');
    url.searchParams.set(
      'fields',
      'code,product_name,product_name_en,brands,categories,image_front_small_url,image_front_url,quantity'
    );

    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': userAgent },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json({ results: [], source: 'error' });
    }

    const data = await res.json();
    const results = (data.products || [])
      .filter((p: { product_name?: string; product_name_en?: string }) => p.product_name || p.product_name_en)
      .slice(0, 8)
      .map(
        (p: {
          code?: string;
          product_name?: string;
          product_name_en?: string;
          brands?: string;
          categories?: string;
          image_front_small_url?: string;
          image_front_url?: string;
          quantity?: string;
        }) => ({
          barcode: p.code || '',
          name: (p.product_name || p.product_name_en || '').trim(),
          brand: (p.brands || '').split(',')[0].trim(),
          category: inferCategory(p.categories || ''),
          imageUrl: p.image_front_url || p.image_front_small_url || '',
          unit: p.quantity || 'unit',
          source: 'open_food_facts',
        })
      );

    return NextResponse.json({ results, source: 'open_food_facts' });
  } catch (error) {
    console.error('Product autocomplete error:', error);
    return NextResponse.json({ results: [], source: 'error' });
  }
}

function inferCategory(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('dairy') || lower.includes('milk') || lower.includes('yogurt') || lower.includes('cheese')) {
    return 'Dairy & Eggs';
  }
  if (lower.includes('bread') || lower.includes('bakery') || lower.includes('biscuit') || lower.includes('cake')) {
    return 'Bakery & Bread';
  }
  if (lower.includes('fruit') || lower.includes('vegetable') || lower.includes('produce')) {
    return 'Fresh Produce';
  }
  if (lower.includes('chip') || lower.includes('snack') || lower.includes('beverage') || lower.includes('juice') || lower.includes('drink')) {
    return 'Snacks & Beverages';
  }
  if (lower.includes('frozen') || lower.includes('ice')) {
    return 'Frozen Foods';
  }
  if (lower.includes('organic')) {
    return 'Organic & Health';
  }
  return 'Pantry & Staples';
}
