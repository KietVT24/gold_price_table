// components/AdminPageContent.tsx
'use client';

import { useState, useEffect, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import useSWR, { mutate } from 'swr';
import Toast from './Toast';
import VietnamCurrencyInput from './VietnamCurrencyInput';
import type { GoldPriceData, ShopSettings } from '@/types/gold';

type AdminPageContentProps = {
  tenantId: string;
};

type EditablePrice = {
  id: number;
  name: string;
  buy: string;
  sell: string;
};

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function AdminPageContent({ tenantId }: AdminPageContentProps) {
  const router = useRouter();
  const { data, error, isLoading } = useSWR<GoldPriceData>(`/api/gold-price?tenantId=${tenantId}`, fetcher);
  const { data: settingsData } = useSWR<ShopSettings>(`/api/shop-settings?tenantId=${tenantId}`, fetcher);

  const [activeTab, setActiveTab] = useState<'prices' | 'settings'>('prices');
  const [editedPrices, setEditedPrices] = useState<EditablePrice[]>([]);

  const [settings, setSettings] = useState<ShopSettings>({
    shopName: '',
    shopAddress: '',
    shopHotline: '',
    shopNameFontSize: 48,
    shopAddressFontSize: 16,
    shopHotlineFontSize: 16,
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Sync settings data
  useEffect(() => {
    if (settingsData) {
      startTransition(() => {
        setSettings(settingsData);
      });
    }
  }, [settingsData, setSettings]);

  // Sync prices data
  useEffect(() => {
    if (data?.data && !isInitialized) {
      startTransition(() => {
        setEditedPrices(data.data.map(price => ({
          id: price.id,
          name: price.name,
          buy: price.buy.toString(),
          sell: price.sell.toString(),
        })));
        setIsInitialized(true);
      });
    }
  }, [data, isInitialized, setEditedPrices, setIsInitialized]);

  const handleInputChange = (id: number, field: 'name' | 'buy' | 'sell', value: string) => {
    setEditedPrices(prev => prev.map(price => {
      if (price.id === id) {
        return { ...price, [field]: value };
      }
      return price;
    }));
  };

  const handleSaveOne = async (id: number) => {
    setIsSaving(true);
    try {
      const dataToSave = editedPrices.map(price => ({
        id: price.id,
        name: price.name,
        buy: parseInt(price.buy.replace(/\D/g, '')) || 0,
        sell: parseInt(price.sell.replace(/\D/g, '')) || 0,
      }));

      const response = await fetch('/api/gold-price', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: dataToSave }),
      });

      if (response.ok) {
        const result = await response.json();
        await mutate(`/api/gold-price?tenantId=${tenantId}`, result.data, false);
        setToast({ message: `Đã lưu giá ${editedPrices.find(p => p.id === id)?.name}!`, type: 'success' });
      } else {
        const errorData = await response.json();
        setToast({ message: `Lỗi: ${errorData.error || 'Không thể lưu'}`, type: 'error' });
      }
    } catch {
      console.error('Save error: unknown');
      setToast({ message: 'Lỗi kết nối server!', type: 'error' });
    }
    setIsSaving(false);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const dataToSave = editedPrices.map(price => ({
        id: price.id,
        name: price.name,
        buy: parseInt(price.buy.replace(/\D/g, '')) || 0,
        sell: parseInt(price.sell.replace(/\D/g, '')) || 0,
      }));

      const response = await fetch('/api/gold-price', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: dataToSave }),
      });

      if (response.ok) {
        const result = await response.json();
        await mutate(`/api/gold-price?tenantId=${tenantId}`, result.data, false);
        setToast({
          message: 'Đã cập nhật giá - tất cả khách hàng đang thấy giá mới!',
          type: 'success'
        });
      } else {
        const errorData = await response.json();
        setToast({ message: `Lỗi: ${errorData.error || 'Không thể lưu'}`, type: 'error' });
      }
    } catch {
      console.error('Save error: unknown');
      setToast({ message: 'Lỗi kết nối server!', type: 'error' });
    }
    setIsSaving(false);
  };

  const handleAddNew = () => {
    const newId = editedPrices.length > 0
      ? Math.max(...editedPrices.map(p => p.id)) + 1
      : 1;

    setEditedPrices([...editedPrices, {
      id: newId,
      name: 'Vàng mới',
      buy: '0',
      sell: '0',
    }]);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc muốn xóa loại vàng này?')) return;

    const updatedPrices = editedPrices.filter(p => p.id !== id);
    setEditedPrices(updatedPrices);

    const dataToSave = updatedPrices.map(price => ({
      id: price.id,
      name: price.name,
      buy: parseInt(price.buy.replace(/\D/g, '')) || 0,
      sell: parseInt(price.sell.replace(/\D/g, '')) || 0,
    }));

    setIsSaving(true);
    try {
      const response = await fetch('/api/gold-price', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: dataToSave }),
      });

      if (response.ok) {
        const result = await response.json();
        await mutate(`/api/gold-price?tenantId=${tenantId}`, result.data, false);
        setToast({ message: 'Đã xóa thành công!', type: 'success' });
      } else {
        setToast({ message: 'Lỗi khi xóa!', type: 'error' });
      }
    } catch {
      setToast({ message: 'Lỗi kết nối!', type: 'error' });
    }
    setIsSaving(false);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/shop-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        await mutate(`/api/shop-settings?tenantId=${tenantId}`);
        setToast({ message: 'Đã lưu cấu hình cửa hàng!', type: 'success' });
      } else {
        setToast({ message: 'Lỗi khi lưu cấu hình!', type: 'error' });
      }
    } catch {
      setToast({ message: 'Lỗi kết nối!', type: 'error' });
    }
    setIsSaving(false);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-50">
        <div className="bg-white p-8 rounded-lg shadow-2xl max-w-2xl">
          <h1 className="text-3xl font-bold mb-4 text-red-600">⚠️ Lỗi tải dữ liệu</h1>
          <p className="text-xl mb-4">Không thể kết nối đến API</p>
          <div className="bg-gray-100 p-4 rounded text-sm font-mono mb-4">
            {error?.message || "Unknown error"}
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold"
            >
              🔄 Tải lại
            </button>
            <button
              onClick={() => router.push('/')}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-bold"
            >
              ← Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-6xl mb-4 animate-bounce">🔧</div>
        <div className="text-2xl font-bold text-gray-700">Đang tải dữ liệu...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800">
              🔧 Quản Trị Hệ Thống
            </h1>
            <button
              onClick={() => router.push('/')}
              className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 text-lg font-medium"
            >
              ← Thoát
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mb-8 border-b-2">
            <button
              onClick={() => setActiveTab('prices')}
              className={`px-6 py-3 font-bold text-lg transition-colors ${
                activeTab === 'prices'
                  ? 'text-blue-600 border-b-4 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              💰 Quản lý giá vàng
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-6 py-3 font-bold text-lg transition-colors ${
                activeTab === 'settings'
                  ? 'text-blue-600 border-b-4 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              ⚙️ Cấu hình cửa hàng
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'prices' && (
            <>
              {editedPrices.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📝</div>
                  <p className="text-xl text-gray-600 mb-6">Chưa có loại vàng nào</p>
                  <button
                    onClick={handleAddNew}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 text-lg font-medium"
                  >
                    ➕ Thêm loại vàng đầu tiên
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {editedPrices.map((price) => (
                      <div key={price.id} className="border-2 border-gray-200 rounded-lg p-6 hover:border-blue-400 transition-colors">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Tên vàng
                            </label>
                            <input
                              type="text"
                              value={price.name}
                              onChange={(e) => handleInputChange(price.id, 'name', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Giá mua vào
                            </label>
                            <VietnamCurrencyInput
                              value={price.buy}
                              onChange={(value) => handleInputChange(price.id, 'buy', value)}
                              placeholder="0"
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-green-600 font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Giá bán ra
                            </label>
                            <VietnamCurrencyInput
                              value={price.sell}
                              onChange={(value) => handleInputChange(price.id, 'sell', value)}
                              placeholder="0"
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-red-600 font-semibold"
                            />
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSaveOne(price.id)}
                              disabled={isSaving}
                              className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-medium"
                            >
                              💾 Lưu
                            </button>
                            <button
                              onClick={() => handleDelete(price.id)}
                              disabled={isSaving}
                              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:bg-gray-400 font-medium"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 flex gap-4">
                    <button
                      onClick={handleAddNew}
                      disabled={isSaving}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 text-lg font-medium disabled:bg-gray-400"
                    >
                      ➕ Thêm loại vàng mới
                    </button>

                    <button
                      onClick={handleSaveAll}
                      disabled={isSaving}
                      className="flex-1 bg-gradient-to-r from-green-600 to-green-700 text-white px-6 py-3 rounded-lg hover:from-green-700 hover:to-green-800 text-xl font-bold disabled:from-gray-400 disabled:to-gray-400 shadow-lg"
                    >
                      💾 LƯU TẤT CẢ
                    </button>
                  </div>

                  <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                    <p className="text-sm text-yellow-800">
                      <strong>Lưu ý:</strong> Sau khi lưu, tất cả màn hình đang hiển thị sẽ tự động cập nhật giá mới trong vòng 3 giây!
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Shop Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tên cửa hàng
                  </label>
                  <input
                    type="text"
                    value={settings.shopName}
                    onChange={(e) => setSettings({...settings, shopName: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800"
                  />
                </div>

                {/* Shop Name Font Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Kích thước chữ tên cửa hàng: {settings.shopNameFontSize}px
                  </label>
                  <input
                    type="range"
                    min="24"
                    max="80"
                    value={settings.shopNameFontSize}
                    onChange={(e) => setSettings({...settings, shopNameFontSize: parseInt(e.target.value)})}
                    className="w-full"
                  />
                </div>

                {/* Shop Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Địa chỉ
                  </label>
                  <input
                    type="text"
                    value={settings.shopAddress}
                    onChange={(e) => setSettings({...settings, shopAddress: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800"
                  />
                </div>

                {/* Address Font Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Kích thước chữ địa chỉ: {settings.shopAddressFontSize}px
                  </label>
                  <input
                    type="range"
                    min="12"
                    max="32"
                    value={settings.shopAddressFontSize}
                    onChange={(e) => setSettings({...settings, shopAddressFontSize: parseInt(e.target.value)})}
                    className="w-full"
                  />
                </div>

                {/* Shop Hotline */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={settings.shopHotline}
                    onChange={(e) => setSettings({...settings, shopHotline: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800"
                  />
                </div>

                {/* Hotline Font Size */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Kích thước chữ số điện thoại: {settings.shopHotlineFontSize}px
                  </label>
                  <input
                    type="range"
                    min="12"
                    max="32"
                    value={settings.shopHotlineFontSize}
                    onChange={(e) => setSettings({...settings, shopHotlineFontSize: parseInt(e.target.value)})}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Preview */}
              <div className="border-2 border-gray-200 rounded-lg p-6 bg-gray-50">
                <h3 className="text-lg font-bold mb-4 text-gray-700">Xem trước:</h3>
                <div className="bg-red-800 p-6 rounded-lg">
                  <h1
                    className="text-yellow-400 font-black tracking-wider text-center"
                    style={{ fontSize: `${settings.shopNameFontSize}px` }}
                  >
                    {settings.shopName}
                  </h1>
                  <div className="mt-4 flex justify-center gap-4 text-white">
                    <span style={{ fontSize: `${settings.shopAddressFontSize}px` }}>
                      {settings.shopAddress}
                    </span>
                    <span>|</span>
                    <span style={{ fontSize: `${settings.shopHotlineFontSize}px` }}>
                      {settings.shopHotline}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSaveSettings}
                disabled={isSaving}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-lg hover:from-blue-700 hover:to-blue-800 text-xl font-bold disabled:from-gray-400 disabled:to-gray-400 shadow-lg"
              >
                💾 LƯU CẤU HÌNH
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}