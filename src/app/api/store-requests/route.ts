import { NextRequest, NextResponse } from 'next/server';
import {
  createSupabaseAdminClient,
  isAdminServiceConfigured,
} from '@/lib/supabase/admin';
import { createServerClient } from '@supabase/ssr';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const ownerName = String(body.ownerName || '').trim();
    const shopName = String(body.shopName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const category = String(body.category || 'Supermarket').trim();
    const address = String(body.address || '').trim();
    const area = String(body.area || '').trim();
    const city = String(body.city || 'Chennai').trim();
    const pincode = String(body.pincode || '').trim();
    const openingHours = String(body.openingHours || '8:00 AM – 9:30 PM').trim();
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!ownerName || !shopName || !email || !phone || !address || !area || !pincode) {
      return NextResponse.json(
        { error: 'Please fill in all required store request fields.' },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Database is not configured on this server.' },
        { status: 503 }
      );
    }

    const client = isAdminServiceConfigured()
      ? createSupabaseAdminClient()
      : createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          { cookies: { getAll: () => [], setAll: () => {} } }
        );

    const { data, error } = await client
      .from('store_requests')
      .insert({
        owner_name: ownerName,
        shop_name: shopName,
        email,
        phone,
        category,
        address,
        area,
        city,
        pincode,
        opening_hours: openingHours,
        notes,
        status: 'pending',
      })
      .select('id, status, created_at')
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, request: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit request.' },
      { status: 500 }
    );
  }
}
