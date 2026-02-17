// app/page.tsx hoặc app/[tenantId]/page.tsx
'use client';

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from 'next/navigation';
import { useSession } from "next-auth/react";
import useSWR from "swr";
import Clock from "@/components/Clock";
import GoldPriceTable from "@/components/GoldPriceTable";
import type { GoldPriceData, ShopSettings } from "@/types/gold";
import { getLunarDate } from "@/lib/utils";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function HomeContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const tenantId = session?.user?.tenantId || searchParams.get('shop') || 'tenant_demo'; // URL: /?shop=tenant_123

  const { data, error, isLoading } = useSWR<GoldPriceData>(
    `/api/gold-price?tenantId=${tenantId}`,
    fetcher,
    {
      refreshInterval: 3000,
      revalidateOnFocus: true,
    }
  );

  const { data: settings } = useSWR<ShopSettings>(
    `/api/shop-settings?tenantId=${tenantId}`,
    fetcher,
    {
      refreshInterval: 5000,
    }
  );

  const [tvMode, setTvMode] = useState(false);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "t") {
        setTvMode(!tvMode);
      }
    };
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [tvMode]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-700 text-white p-8">
        <div className="bg-red-900 p-8 rounded-lg shadow-2xl max-w-2xl">
          <h1 className="text-3xl font-bold mb-4">⚠️ Lỗi kết nối</h1>
          <p className="text-xl mb-4">Không thể tải dữ liệu giá vàng</p>
          <p className="text-sm mb-4">TenantId: {tenantId}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-bold"
          >
            🔄 Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-700">
        <div className="text-yellow-400 text-6xl mb-4 animate-bounce">💰</div>
        <div className="text-3xl text-white font-bold">Đang tải giá vàng...</div>
      </div>
    );
  }

  const shopName = settings?.shopName || "Hiệu vàng";
  const shopAddress = settings?.shopAddress || "Chưa cập nhật";
  const shopHotline = settings?.shopHotline || "Chưa cập nhật";
  const shopNameFontSize = settings?.shopNameFontSize || 48;
  const shopAddressFontSize = settings?.shopAddressFontSize || 16;
  const shopHotlineFontSize = settings?.shopHotlineFontSize || 16;

  return (
    <div className="min-h-screen bg-red-700">
      <header className="bg-red-800 shadow-xl sticky top-0 z-40">
        <div className="px-4 py-4 text-center">
          <h1 
            className="font-black text-yellow-400 tracking-wider drop-shadow-lg"
            style={{ fontSize: `${shopNameFontSize}px` }}
          >
            {shopName.toUpperCase()}
          </h1>

          <div className="mt-2 flex justify-center items-center gap-3 text-xl md:text-2xl lg:text-3xl font-bold text-yellow-300 tracking-wide">
            <span>GIÁ VÀNG HÔM NAY</span>
            <Clock mode="inline" />
          </div>
        </div>

        <div className="bg-green-700 px-4 py-2 flex items-center justify-between">
          <div 
            className="text-white font-medium"
            style={{ fontSize: `${shopAddressFontSize}px` }}
          >
            <span>{shopAddress}</span>
            <span className="mx-2">|</span>
            <span style={{ fontSize: `${shopHotlineFontSize}px` }}>
              {shopHotline}
            </span>
          </div>

          <div className="text-yellow-200 text-right">
            Âm lịch: {getLunarDate(new Date())}
          </div>
        </div>
      </header>

      <main className="w-full mx-auto py-6 px-4">
        <div className="bg-red-600 overflow-hidden rounded-lg shadow-2xl">
          <GoldPriceTable prices={data.data} tvMode={tvMode} />
        </div>
      </main>

      {tvMode && (
        <button
          onClick={() => setTvMode(false)}
          className="fixed bottom-8 left-8 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg hover:bg-blue-700 text-xl font-bold z-50"
        >
          Thoát chế độ TV
        </button>
      )}

      {/* Link to admin */}
      <a
        href="/admin"
        className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 text-sm"
      >
        🔐 Đăng nhập Admin
      </a>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-red-700 flex items-center justify-center">
        <div className="text-yellow-400 text-6xl mb-4 animate-bounce">💰</div>
        <div className="text-3xl text-white font-bold">Đang tải...</div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}

export const dynamic = 'force-dynamic';