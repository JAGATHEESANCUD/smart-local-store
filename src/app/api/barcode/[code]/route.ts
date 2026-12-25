import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxies barcode lookup to Open Food Facts API (free, no API key needed).
 * IMPORTANT: Never invents or returns an expiry date — shopkeepers must always
 * inspect the physical package and enter the real expiry date manually.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const sanitized = code.replace(/[^0-9A-Za-z-]/g, '').slice(0, 32);

  if (!sanitized || sanitized.length < 4) {
    return NextResponse.json(
      { found: false, message: 'Invalid barcode format.' },
      { status: 400 }
    );
  }

  try {
    const userAgent =
      process.env.OPEN_FOOD_FACTS_USER_AGENT || 'NearSave/1.0 (https://nearsave.local)';
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(sanitized)}.json`,
      {
        headers: { 'User-Agent': userAgent },
        next: { revalidate: 86400 },
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          found: false,
          barcode: sanitized,
          message: 'Product not found in Open Food Facts. Enter details manually.',
        },
        { status: 200 }
      );
    }

    const data = await res.json();
    if (data.status !== 1 || !data.product) {
      return NextResponse.json({
        found: false,
        barcode: sanitized,
        message: 'No matching product found. You can enter the details manually below.',
      });
    }

    const p = data.product;
    return NextResponse.json({
      found: true,
      source: 'open_food_facts',
      barcode: sanitized,
      product: {
        name: p.product_name || p.product_name_en || '',
        brand: p.brands || '',
        category: inferCategory(p.categories || ''),
        imageUrl: p.image_front_url || p.image_url || '',
        unit: p.quantity || 'unit',
        description: p.generic_name || p.ingredients_text?.slice(0, 140) || '',
      },
      expiryNotice:
        'Barcode databases never include batch expiry dates. Please check the physical packaging and enter the expiry date manually.',
    });
  } catch (error) {
    console.error('Barcode lookup error:', error);
    return NextResponse.json({
      found: false,
      barcode: sanitized,
      message: 'Could not reach product lookup service. Enter details manually.',
    });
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
  if (lower.includes('beverage') || lower.includes('juice') || lower.includes('drink') || lower.includes('snack')) {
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
