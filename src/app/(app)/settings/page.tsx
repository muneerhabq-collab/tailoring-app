'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, signOut } from '@/lib/supabase';
import { Header } from '@/components/layout/header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LogOut,
  User,
  Store,
  Mail,
  Scissors,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<{
    email: string;
    fullName: string;
    shopName: string;
  } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser({
          email: user.email || '',
          fullName: user.user_metadata?.full_name || '',
          shopName: user.user_metadata?.shop_name || '',
        });
      }
    });
  }, []);

  async function handleSignOut() {
    await signOut();
    router.replace('/login');
  }

  return (
    <div>
      <Header title="الإعدادات" />

      <div className="p-4 space-y-4">
        {/* Profile */}
        <Card>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-xl">
              {user?.fullName?.charAt(0) || '?'}
            </div>
            <div>
              <h2 className="text-lg font-bold text-surface-900">{user?.fullName}</h2>
              {user?.shopName && (
                <p className="text-sm text-surface-500">{user.shopName}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="w-4 h-4 text-surface-400" />
              <span className="text-surface-600" dir="ltr">{user?.email}</span>
            </div>
            {user?.shopName && (
              <div className="flex items-center gap-3 text-sm">
                <Store className="w-4 h-4 text-surface-400" />
                <span className="text-surface-600">{user.shopName}</span>
              </div>
            )}
          </div>
        </Card>

        {/* App Info */}
        <Card>
          <div className="text-center py-4">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-brand-50 flex items-center justify-center">
              <Scissors className="w-6 h-6 text-brand-600" />
            </div>
            <h3 className="text-base font-bold text-surface-800">خيّاط</h3>
            <p className="text-xs text-surface-500 mt-1">نظام إدارة طلبات الخياطة v1.0</p>
            <p className="text-xs text-surface-400 mt-0.5">مع إشعارات واتساب تلقائية</p>
          </div>
        </Card>

        {/* Sign Out */}
        <Button
          variant="danger"
          size="lg"
          icon={<LogOut className="w-5 h-5" />}
          onClick={handleSignOut}
          className="w-full"
        >
          تسجيل الخروج
        </Button>
      </div>
    </div>
  );
}
