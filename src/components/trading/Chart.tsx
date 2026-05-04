import { useEffect, useRef, useState } from 'react';
import { createChart, ColorType, CrosshairMode, type IChartApi, type ISeriesApi } from 'lightweight-charts';
import { fetchCandleData } from '../../lib/marketApi';
import type { UTCTimestamp } from 'lightweight-charts';

interface ChartProps {
  symbol: string;
  currentPrice: number;
}

const TIMEFRAMES = ['1W', '1M', '3M', '6M', '1Y'];

export default function Chart({ symbol, currentPrice }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const [timeframe, setTimeframe] = useState('3M');
  const [loading, setLoading] = useState(true);
  const [ohlc, setOhlc] = useState({ open: 0, high: 0, low: 0, close: 0, volume: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0f1117' },
        textColor: '#6b7280',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1e2538' },
        horzLines: { color: '#1e2538' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#374151', labelBackgroundColor: '#1e2538' },
        horzLine: { color: '#374151', labelBackgroundColor: '#1e2538' },
      },
      rightPriceScale: {
        borderColor: '#1e2538',
        textColor: '#6b7280',
      },
      timeScale: {
        borderColor: '#1e2538',
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time: number) => {
          const d = new Date(time * 1000);
          return `${d.getMonth() + 1}/${d.getDate()}`;
        },
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    const volumeSeries = chart.addHistogramSeries({
      color: '#10b981',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    chart.subscribeCrosshairMove(param => {
      if (param.time && candleSeriesRef.current) {
        const data = param.seriesData.get(candleSeriesRef.current) as { open: number; high: number; low: number; close: number } | undefined;
        const volData = param.seriesData.get(volumeSeriesRef.current!) as { value: number } | undefined;
        if (data) {
          setOhlc({ open: data.open, high: data.high, low: data.low, close: data.close, volume: volData?.value ?? 0 });
        }
      }
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current) return;
    setLoading(true);

    fetchCandleData(symbol, timeframe).then(data => {
      const days = timeframe === '1W' ? 7 : timeframe === '1M' ? 30 : timeframe === '3M' ? 90 : timeframe === '6M' ? 180 : 365;
      const filtered = data.slice(-days);

      const sortedData = [...filtered].sort((a, b) => a.time - b.time);
      const uniqueData = sortedData.filter((item, index, arr) => index === 0 || item.time !== arr[index - 1].time);

      candleSeriesRef.current?.setData(uniqueData.map(d => ({
          time: Number(d.time) as UTCTimestamp,
          open: d.open,
          high: d.high,
          low: d.low,
          close: d.close,
          })));
         volumeSeriesRef.current?.setData(uniqueData.map(d => ({
         time: Number(d.time) as UTCTimestamp,
         value: d.volume,
         color: d.close >= d.open ? '#10b98130' : '#ef444430',
         })));
      if (uniqueData.length > 0) {
        const last = uniqueData[uniqueData.length - 1];
        setOhlc({ open: last.open, high: last.high, low: last.low, close: last.close, volume: last.volume });
      }

      chartRef.current?.timeScale().fitContent();
      setLoading(false);
    });
  }, [symbol, timeframe]);

  useEffect(() => {
    if (!candleSeriesRef.current || currentPrice === 0) return;
     const now = Math.floor(Date.now() / 1000);
    candleSeriesRef.current.update({
      time: now as unknown as string,
      open: ohlc.open || currentPrice,
      high: Math.max(ohlc.high || currentPrice, currentPrice),
      low: Math.min(ohlc.low || currentPrice, currentPrice),
      close: currentPrice,
    });
  }, [currentPrice]);

  return (
    <div className="bg-[#0f1117] rounded-xl overflow-hidden border border-[#1e2538]">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1e2538]">
        <div className="flex items-center gap-6 text-xs font-mono">
          {[
            { label: 'O', value: ohlc.open, color: 'text-gray-400' },
            { label: 'H', value: ohlc.high, color: 'text-emerald-400' },
            { label: 'L', value: ohlc.low, color: 'text-red-400' },
            { label: 'C', value: ohlc.close, color: ohlc.close >= ohlc.open ? 'text-emerald-400' : 'text-red-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-1">
              <span className="text-gray-600">{label}</span>
              <span className={color}>{value > 0 ? value.toFixed(value < 10 ? 4 : 2) : '-'}</span>
            </div>
          ))}
          <div className="flex items-center gap-1">
            <span className="text-gray-600">V</span>
            <span className="text-gray-400">{ohlc.volume > 0 ? (ohlc.volume / 1000).toFixed(0) + 'K' : '-'}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {TIMEFRAMES.map(tf => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${timeframe === tf ? 'bg-emerald-500/10 text-emerald-400' : 'text-gray-500 hover:text-white'}`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="relative" style={{ height: '380px' }}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f1117] z-10">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
      </div>
    </div>
  );
}
