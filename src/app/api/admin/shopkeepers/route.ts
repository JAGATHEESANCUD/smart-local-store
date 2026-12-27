import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import {
  createSupabaseAdminClient,
  isAdminServiceConfigured,
  isEmailAllowedAdmin,
} from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';

async function verifyAdminRequest(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      status: 503,
      message: 'Supabase is not configured on the server.',
    };
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {},
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401, message: 'Authentication required.' };
  }

  let isAdmin =
    isEmailAllowedAdmin(user.email) || user.user_metadata?.role === 'admin';

  if (!isAdmin) {
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.role === 'admin') isAdmin = true;
  }

  if (!isAdmin) {
    return { ok: false as const, status: 403, message: 'Admin privileges required.' };
  }

  if (!isAdminServiceConfigured()) {
    return {
      ok: false as const,
      status: 503,
      message:
        'Missing SUPABASE_SERVICE_ROLE_KEY in server environment (.env.local / hosting env).',
    };
  }

  return { ok: true as const, adminUser: user };
}

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const admin = createSupabaseAdminClient();
    const [{ data: users }, { data: shops }, { data: requests, error: reqErr }] =
      await Promise.all([
        admin
          .from('users')
          .select('id, full_name, email, phone, role, created_at')
          .eq('role', 'shopkeeper')
          .order('created_at', { ascending: false }),
        admin
          .from('shops')
          .select('id, owner_id, name, category, area, city, phone, address, pincode, opening_hours, latitude, longitude, is_approved, created_at')
          .order('created_at', { ascending: false }),
        admin
          .from('store_requests')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

    const shopByOwner = new Map((shops || []).map((s) => [s.owner_id, s]));

    const shopkeepers = (users || []).map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone || '',
      createdAt: u.created_at,
      shop: shopByOwner.get(u.id) || null,
    }));

    return NextResponse.json({
      shopkeepers,
      shops: shops || [],
      requests: reqErr ? [] : requests || [],
      requestsMigrationMissing: Boolean(reqErr),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load admin data.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const action = String(body.action || 'create_shopkeeper');
    const admin = createSupabaseAdminClient();

    if (action === 'reject_request') {
      const requestId = String(body.requestId || '').trim();
      if (!requestId) {
        return NextResponse.json({ error: 'requestId is required.' }, { status: 400 });
      }
      const { error } = await admin
        .from('store_requests')
        .update({ status: 'rejected' })
        .eq('id', requestId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_shop') {
      const shopName = String(body.shopName || '').trim();
      const category = String(body.category || 'Supermarket').trim();
      const area = String(body.area || '').trim();
      const city = String(body.city || 'Chennai').trim();
      const address = String(body.address || `${area}, ${city}`).trim();
      const phone = String(body.phone || '').trim();
      const pincode = String(body.pincode || '600001').trim();
      const openingHours = String(body.openingHours || '8:00 AM – 9:30 PM').trim();
      const parsedLat = Number(body.latitude);
      const parsedLng = Number(body.longitude);
      const latitude = Number.isFinite(parsedLat) ? parsedLat : 13.0418;
      const longitude = Number.isFinite(parsedLng) ? parsedLng : 80.2341;

      if (!shopName) {
        return NextResponse.json({ error: 'Shop name is required.' }, { status: 400 });
      }

      const { data: shop, error: shopErr } = await admin
        .from('shops')
        .insert({
          owner_id: auth.adminUser.id,
          name: shopName,
          category,
          address,
          area: area || city,
          city,
          pincode,
          phone: phone || 'N/A',
          opening_hours: openingHours,
          latitude,
          longitude,
          is_approved: true,
        })
        .select()
        .single();

      if (shopErr) return NextResponse.json({ error: shopErr.message }, { status: 500 });
      return NextResponse.json({ ok: true, shop }, { status: 201 });
    }

    // Default: create shopkeeper account + linked shop (optionally approving a store_request)
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const phone = String(body.phone || '').trim();
    const shopName = String(body.shopName || '').trim();
    const category = String(body.category || 'Supermarket').trim();
    const address = String(body.address || '').trim();
    const area = String(body.area || '').trim();
    const city = String(body.city || 'Chennai').trim();
    const pincode = String(body.pincode || '600001').trim();
    const openingHours = String(body.openingHours || '8:00 AM – 9:30 PM').trim();
    const requestId = body.requestId ? String(body.requestId).trim() : null;
    const parsedLat = Number(body.latitude);
    const parsedLng = Number(body.longitude);
    const latitude = Number.isFinite(parsedLat) ? parsedLat : 13.0418;
    const longitude = Number.isFinite(parsedLng) ? parsedLng : 80.2341;

    if (!fullName || !email || password.length < 8 || !shopName) {
      return NextResponse.json(
        { error: 'Full name, valid email, password (min 8 chars), and shop name are required.' },
        { status: 400 }
      );
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'shopkeeper' },
    });

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message || 'Unable to create auth account.' },
        { status: 400 }
      );
    }

    const userId = created.user.id;
    const { error: profileErr } = await admin.from('users').upsert({
      id: userId,
      full_name: fullName,
      email,
      phone,
      role: 'shopkeeper',
    });

    if (profileErr) {
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }

    const { data: shop, error: shopErr } = await admin
      .from('shops')
      .insert({
        owner_id: userId,
        name: shopName,
        category,
        address: address || `${area}, ${city}`,
        area: area || city,
        city,
        pincode,
        phone: phone || 'N/A',
        opening_hours: openingHours,
        latitude,
        longitude,
        is_approved: true,
      })
      .select()
      .single();

    if (shopErr) {
      return NextResponse.json(
        { error: `User created, but shop insert failed: ${shopErr.message}` },
        { status: 500 }
      );
    }

    if (requestId) {
      await admin
        .from('store_requests')
        .update({ status: 'approved' })
        .eq('id', requestId);
    }

    return NextResponse.json({ ok: true, id: userId, shop }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin action failed.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const confirmText = String(body.confirmText || '').trim();
    if (confirmText.toUpperCase() !== 'DELETE') {
      return NextResponse.json(
        { error: 'Confirmation required: type DELETE to confirm removal.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();

    if (body.shopId) {
      const shopId = String(body.shopId).trim();
      const { error } = await admin.from('shops').delete().eq('id', shopId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, deletedShopId: shopId });
    }

    const userId = String(body.userId || '').trim();
    if (!userId) {
      return NextResponse.json({ error: 'userId or shopId is required.' }, { status: 400 });
    }
    if (userId === auth.adminUser.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own active admin account.' },
        { status: 400 }
      );
    }

    await admin.from('shops').delete().eq('owner_id', userId);
    await admin.from('users').delete().eq('id', userId);
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

    return NextResponse.json({ ok: true, deletedUserId: userId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to remove record.' },
      { status: 500 }
    );
  }
}
