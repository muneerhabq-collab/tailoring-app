'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signUp } from '@/lib/supabase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Mail, Lock, User, Store, Scissors } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    shopName: '',
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function update(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    setLoading(true);
    const { error: authError } = await signUp(
      form.email,
      form.password,
      form.fullName,
      form.shopName
    );

    if (authError) {
      setError(authError.message === 'User already registered' 
        ? 'البريد الإلكتروني مسجل مسبقاً' 
        : 'حدث خطأ أثناء التسجيل');
      setLoading(false);
      return;
    }

    router.replace('/dashboard');
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-surface-50">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-brand-200/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-brand-300/15 blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10 animate-slide-up">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/25">
            <Scissors className="w-8 h-8 text-white" strokeWidth={1.8} />
          </div>
          <h1 className="text-2xl font-bold text-surface-900">حساب جديد</h1>
          <p className="text-surface-500 mt-1 text-sm">سجّل وابدأ بإدارة طلباتك</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="الاسم الكامل"
            placeholder="محمد أحمد"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            icon={<User className="w-4 h-4" />}
            required
          />

          <Input
            label="اسم المشغل (اختياري)"
            placeholder="مشغل الأناقة"
            value={form.shopName}
            onChange={(e) => update('shopName', e.target.value)}
            icon={<Store className="w-4 h-4" />}
          />

          <Input
            label="البريد الإلكتروني"
            type="email"
            placeholder="example@email.com"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            icon={<Mail className="w-4 h-4" />}
            required
            dir="ltr"
          />

          <Input
            label="كلمة المرور"
            type="password"
            placeholder="6 أحرف على الأقل"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            icon={<Lock className="w-4 h-4" />}
            required
            dir="ltr"
          />

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full" size="lg">
            إنشاء حساب
          </Button>
        </form>

        <p className="text-center text-sm text-surface-500 mt-6">
          عندك حساب؟{' '}
          <Link href="/login" className="text-brand-600 font-semibold hover:underline">
            سجّل دخولك
          </Link>
        </p>
      </div>
    </div>
  );
}
