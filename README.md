# خيّاط — نظام إدارة طلبات الخياطة

نظام متكامل لإدارة طلبات الخياطة والمقاسات مع إشعارات واتساب تلقائية.

## المميزات

- ✂️ **إدارة الطلبات** — إنشاء، تتبع، وتحديث حالة الطلبات
- 📏 **المقاسات** — حفظ مقاسات متعددة لكل عميل
- 💬 **إشعارات واتساب** — إرسال تحديثات تلقائية للعملاء عند تغيير حالة الطلب
- 👥 **إدارة العملاء** — قاعدة بيانات العملاء مع سجل الطلبات
- 📱 **تصميم موبايل أولاً** — واجهة عربية RTL محسّنة للجوال
- 🔒 **أمان** — Row Level Security مع Supabase Auth

## التقنيات

- **Next.js 14** — App Router + TypeScript
- **Tailwind CSS** — تصميم RTL
- **Supabase** — Auth + Database + RLS
- **IBM Plex Sans Arabic** — خط عربي احترافي
- **Lucide Icons** — أيقونات خفيفة

## التثبيت

### 1. استنسخ المشروع

```bash
git clone <repo-url>
cd tailoring-app
npm install
```

### 2. أعد Supabase

1. أنشئ مشروع جديد في [supabase.com](https://supabase.com)
2. اذهب إلى SQL Editor
3. شغّل الملف `supabase/migrations/001_initial_schema.sql`
4. فعّل Authentication > Email/Password

### 3. أعد المتغيرات البيئية

```bash
cp .env.local.example .env.local
```

عدّل `.env.local` وأضف:
- `NEXT_PUBLIC_SUPABASE_URL` — من Supabase Dashboard > Settings > API
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — من نفس الصفحة

### 4. شغّل المشروع

```bash
npm run dev
```

افتح [http://localhost:3000](http://localhost:3000)

## هيكل المشروع

```
src/
├── app/
│   ├── layout.tsx          — RTL + Arabic font
│   ├── page.tsx            — Redirect
│   ├── (auth)/
│   │   ├── login/          — تسجيل الدخول
│   │   └── register/       — إنشاء حساب
│   └── (app)/
│       ├── layout.tsx      — Bottom nav + auth
│       ├── dashboard/      — لوحة التحكم
│       ├── orders/         — الطلبات
│       ├── customers/      — العملاء
│       └── settings/       — الإعدادات
├── components/
│   ├── ui/                 — Button, Input, Card, Badge
│   └── layout/             — Header, BottomNav
├── lib/
│   ├── supabase.ts         — Supabase client
│   ├── whatsapp.ts         — WhatsApp integration
│   ├── utils.ts            — Utilities
│   └── types.ts            — TypeScript types
└── supabase/
    └── migrations/         — SQL schema
```

## سير عمل الطلب

```
جديد → مؤكد → قيد القص → قيد الخياطة → تشطيب → جاهز → تم التسليم
```

كل تغيير حالة يرسل إشعار واتساب تلقائي للعميل.

## الترخيص

MIT
