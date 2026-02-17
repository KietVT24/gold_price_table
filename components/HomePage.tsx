// components/HomePage.tsx
"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import Clock from "./Clock";
import GoldPriceTable from "./GoldPriceTable";
import AdminLoginModal from "./AdminLoginModal";
import type { GoldPriceData, ShopSettings } from "@/types/gold";
import { getLunarDate } from "@/lib/utils";

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function HomePage() {
  const { data, error, isLoading } = useSWR<GoldPriceData>("/api/gold-price", fetcher, {
    refreshInterval: 3000,
    revalidateOnFocus: true,
  });

  const { data: settings } = useSWR<ShopSettings>("/api/shop-settings", fetcher, {
    refreshInterval: 5000,
  });

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [tvMode, setTvMode] = useState(false);
  const [doubleClickTimeout, setDoubleClickTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "t") {
        setTvMode(!tvMode);
      }
    };
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [tvMode]);

  const handleAdminClick = () => {
    if (doubleClickTimeout) {
      clearTimeout(doubleClickTimeout);
      setDoubleClickTimeout(null);
      setShowAdminModal(true);
    } else {
      const timeout = setTimeout(() => {
        setDoubleClickTimeout(null);
      }, 300);
      setDoubleClickTimeout(timeout);
    }
  };

  if (error) {
    console.error("API Error:", error);
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-700 text-white p-8">
        <div className="bg-red-900 p-8 rounded-lg shadow-2xl max-w-2xl">
          <h1 className="text-3xl font-bold mb-4">⚠️ Lỗi kết nối API</h1>
          <p className="text-xl mb-4">Không thể tải dữ liệu giá vàng</p>
          <div className="bg-black/30 p-4 rounded text-sm font-mono mb-4">
            <p>Error: {error?.message || "Unknown error"}</p>
          </div>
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

  if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-700 text-white">
        <div className="text-6xl mb-4">📭</div>
        <div className="text-2xl font-bold">Chưa có dữ liệu giá vàng</div>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-bold"
        >
          🔄 Tải lại
        </button>
      </div>
    );
  }

  const shopName = settings?.shopName || "Hiệu vàng Kiều Anh";
  const shopAddress = settings?.shopAddress || "442 Quang Trung, Vân Canh";
  const shopHotline = settings?.shopHotline || "0914012392";
  const shopNameFontSize = settings?.shopNameFontSize || 48;
  const shopAddressFontSize = settings?.shopAddressFontSize || 16;
  const shopHotlineFontSize = settings?.shopHotlineFontSize || 16;

  return (
    <div className="min-h-screen bg-red-700">
      <header className="bg-red-800 shadow-xl sticky top-0 z-40">
        {/* PHẦN TRÊN */}
        <div className="px-4 py-4 text-center">
          {/* TÊN TIỆM */}
          <h1 
            className="font-black text-yellow-400 tracking-wider drop-shadow-lg"
            style={{ fontSize: `${shopNameFontSize}px` }}
          >
            {shopName.toUpperCase()}
          </h1>

          {/* GIÁ VÀNG HÔM NAY + NGÀY + GIỜ */}
          <div className="mt-2 flex justify-center items-center gap-3 text-xl md:text-2xl lg:text-3xl font-bold text-yellow-300 tracking-wide">
            <span>GIÁ VÀNG HÔM NAY</span>
            <Clock mode="inline" />
          </div>
        </div>

        {/* THANH DƯỚI */}
        <div className="bg-green-700 px-4 py-2 flex items-center justify-between">
          {/* ĐỊA CHỈ + SĐT */}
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

          {/* ÂM LỊCH */}
          <div className="text-yellow-200 text-right">
            Âm lịch: {getLunarDate(new Date())}
          </div>
        </div>
      </header>

      {/* Main Content - Gold Price Table */}
      <main className="w-full mx-auto py-6 px-4">
        <div className="bg-red-600 overflow-hidden rounded-lg shadow-2xl">
          <GoldPriceTable prices={data.data} tvMode={tvMode} />
        </div>
      </main>

      {/* TV Mode Toggle Button */}
      {tvMode && (
        <button
          onClick={() => setTvMode(false)}
          className="fixed bottom-8 left-8 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg hover:bg-blue-700 text-xl font-bold z-50"
        >
          Thoát chế độ TV
        </button>
      )}

      {/* Hidden Admin Access Button */}
      <div
        onClick={handleAdminClick}
        className="fixed bottom-0 right-0 w-32 h-32 cursor-pointer hover:border-2 hover:border-gray-400 opacity-0 hover:opacity-20 transition-all z-30"
        title="Nhấp đúp để truy cập quản trị"
      />

      {/* Admin Login Modal */}
      {showAdminModal && (
        <AdminLoginModal onClose={() => setShowAdminModal(false)} />
      )}
    </div>
  );
}