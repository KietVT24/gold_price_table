// components/GoldPriceTable.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import type { GoldPrice, PriceChange } from '@/types/gold';

function usePreviousSafe<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  const [prev, setPrev] = useState<T | undefined>(undefined);

  useEffect(() => {
    setPrev(ref.current);
    ref.current = value;
  }, [value]);

  return prev;
}

interface GoldPriceTableProps {
  prices: GoldPrice[];
  tvMode?: boolean;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('vi-VN').format(price);
}

export default function GoldPriceTable({ prices, tvMode = false }: GoldPriceTableProps) {
  const prevPrices = usePreviousSafe(prices);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [needsScroll, setNeedsScroll] = useState(false);

  const priceChanges: PriceChange = {};

  if (prevPrices) {
    for (const item of prices) {
      const prev = prevPrices.find((p) => p.id === item.id);
      if (!prev) continue;

      priceChanges[item.id] = {
        buyChange:
          item.buy > prev.buy ? 'up' : item.buy < prev.buy ? 'down' : 'none',
        sellChange:
          item.sell > prev.sell ? 'up' : item.sell < prev.sell ? 'down' : 'none',
      };
    }
  }

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !tvMode) return;

    const checkOverflow = () => {
      const hasOverflow = container.scrollHeight > container.clientHeight;
      setNeedsScroll(hasOverflow);
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [prices, tvMode]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !needsScroll || !tvMode) return;

    let scrollInterval: NodeJS.Timeout;
    let direction = 1;
    let pauseTimeout: NodeJS.Timeout;

    const scroll = () => {
      const maxScroll = container.scrollHeight - container.clientHeight;
      
      if (direction === 1) {
        container.scrollTop += 1;
        
        if (container.scrollTop >= maxScroll - 5) {
          clearInterval(scrollInterval);
          pauseTimeout = setTimeout(() => {
            direction = -1;
            scrollInterval = setInterval(scroll, 50);
          }, 2000);
        }
      } 
      else {
        container.scrollTop -= 1;
        
        if (container.scrollTop <= 5) {
          clearInterval(scrollInterval);
          pauseTimeout = setTimeout(() => {
            direction = 1;
            scrollInterval = setInterval(scroll, 50);
          }, 2000);
        }
      }
    };

    scrollInterval = setInterval(scroll, 50);

    return () => {
      clearInterval(scrollInterval);
      clearTimeout(pauseTimeout);
    };
  }, [needsScroll, tvMode]);

  // Responsive text sizes
  const textSize = tvMode
    ? 'text-[clamp(2rem,4vw,5rem)]'
    : 'text-[clamp(1rem,2.5vw,3rem)]';

  const headerSize = tvMode
    ? 'text-[clamp(2rem,4vw,5rem)]'
    : 'text-[clamp(1rem,2.5vw,3rem)]';

  const paddingSize = tvMode ? 'py-4 px-4' : 'py-4 px-4';

  return (
    <div className="w-full rounded-lg overflow-hidden shadow-2xl bg-gradient-to-b from-[#970000] to-[#7a0000] p-1">

      {/* ==== HEADER ==== */}
      <div className="grid grid-cols-[45%_27.5%_27.5%] text-center font-black">
        <div className={`bg-[#ffd27f] text-red-900 py-4 border-r border-white ${headerSize} rounded-l-lg`}>
          LOẠI VÀNG
        </div>
        <div className={`bg-[#ffb347] text-red-900 py-4 border-r border-white ${headerSize}`}>
          GIÁ MUA
        </div>
        <div className={`bg-[#ffb347] text-red-900 py-4 ${headerSize} rounded-r-lg`}>
          GIÁ BÁN
        </div>
      </div>

      {/* ==== BODY with Auto-scroll ==== */}
      <div
        ref={scrollContainerRef}
        className={`mt-1 w-full border border-white/20 rounded-md overflow-hidden
                    ${tvMode ? 'max-h-[75vh] overflow-y-auto scrollbar-hide' : 'max-h-[70vh] sm:max-h-none overflow-y-auto sm:overflow-visible scrollbar-hide'}`}
        style={{
          scrollBehavior: 'smooth'
        }}
      >
        {prices.map((item) => {
          const change = priceChanges[item.id];

          const buyClass =
            change?.buyChange === 'up'
              ? 'animate-pulse bg-green-100/30'
              : change?.buyChange === 'down'
              ? 'animate-pulse bg-red-100/30'
              : '';

          const sellClass =
            change?.sellChange === 'up'
              ? 'animate-pulse bg-green-100/30'
              : change?.sellChange === 'down'
              ? 'animate-pulse bg-red-100/30'
              : '';

          return (
            <div
              key={item.id}
              className="grid grid-cols-[45%_27.5%_27.5%] border-b border-white/20 text-yellow-200"
            >
              {/* tên vàng */}
              <div className={`${textSize} ${paddingSize} text-left font-semibold text-yellow-100 border-r border-white/20 flex items-center`}>
                {item.name}
              </div>

              {/* giá mua */}
              <div
                className={`
                  ${textSize}
                  ${paddingSize}             
                  border-r
                  border-white/20
                  ${buyClass}
                  flex
                  items-center
                  justify-center
                  font-bold
                `}
              >
                <span className="font-mono text-right tabular-nums tracking-wider inline-block min-w-[12ch]">
                  {formatPrice(item.buy)}
                </span>
              </div>

              {/* giá bán */}
              <div
                className={`
                  ${textSize}
                  ${paddingSize}
                  text-[#ffcc66]
                  ${sellClass}
                  flex
                  items-center
                  justify-center
                  font-bold
                `}
              >
                <span className="font-mono text-right tabular-nums tracking-wider inline-block min-w-[12ch]">
                  {formatPrice(item.sell)}
                </span>
              </div>

            </div>
          );
        })}
      </div>

      {/* Hide scrollbar CSS */}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}