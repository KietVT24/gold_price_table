// app/admin/page.tsx
'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import AdminPageContent from '@/components/AdminPageContent';

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=/admin');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-6xl mb-4 animate-bounce">🔐</div>
        <div className="text-2xl font-bold text-gray-700">Đang xác thực...</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div>
      {/* Header with user info */}
      <div className="bg-blue-600 text-white py-4 px-8 shadow-lg">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Xin chào, {session.user?.name}</h2>
            <p className="text-sm opacity-90">{session.user?.email}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg font-medium"
          >
            🚪 Đăng xuất
          </button>
        </div>
      </div>

      <AdminPageContent tenantId={session.user?.tenantId || ''} />
    </div>
  );
}

export const dynamic = 'force-dynamic';