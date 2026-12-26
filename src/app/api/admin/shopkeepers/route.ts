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
    const { data: users, error: usersErr } = await admin
      .from('users')
      .select('id, full_name, email, phone, role, created_at')
      .eq('role', 'shopkeeper')
      .order('created_at', { ascending: false });

    if (usersErr) {
      return NextResponse.json({ error: usersErr.message }, { status: 500 });
    }

    const { data: shops } = await admin
      .from('shops')
      .select('id, owner_id, name, category, area, city, phone, is_approved');

    const shopMap = new Map((shops || []).map((s) => [s.owner_id, s]));

    const shopkeepers = (users || []).map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone || '',
      createdAt: u.created_at,
      shop: shopMap.get(u.id) || null,
    }));

    return NextResponse.json({ shopkeepers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load shopkeepers' },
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

    if (!fullName || !email || password.length < 8 || !shopName) {
      return NextResponse.json(
        { error: 'Full name, valid email, password (min 8 chars), and shop name are required.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();

    // 1. Create Supabase Auth account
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

    // 2. Insert users profile row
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

    // 3. Create linked shop row
    const slug = `${shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${Date.now().toString(36)}`;
    const { data: shop, error: shopErr } = await admin
      .from('shops')
      .insert({
        owner_id: userId,
        name: shopName,
        slug,
        category,
        address: address || `${area}, ${city}`,
        area: area || city,
        city,
        pincode,
        phone,
        opening_hours: openingHours,
        latitude: 13.0418,
        longitude: 80.2341,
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

    return NextResponse.json({ ok: true, id: userId, shop }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create shopkeeper.' },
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
    const userId = String(body.userId || '').trim();
    const confirmText = String(body.confirmText || '').trim();

    if (!userId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }
    if (confirmText.toUpperCase() !== 'DELETE') {
      return NextResponse.json(
        { error: 'Confirmation required: type DELETE to remove an account.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();

    // Prevent deleting self
    if (userId === auth.adminUser.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own active admin account.' },
        { status: 400 }
      );
    }

    // Delete linked shops first, then profile, then Auth user
    await admin.from('shops').delete().eq('owner_id', userId);
    await admin.from('users').delete().eq('id', userId);
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, deletedUserId: userId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to remove shopkeeper.' },
      { status: 500 }
    );
  }
}
