import { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickSeries, LineSeries, ColorType, createChart, type IChartApi } from 'lightweight-charts';
import { CandlestickChart, ChartLine, RotateCcw } from 'lucide-react';
import { useStockHistory } from '@/hooks/useStockApi';
import { toCandlesticks } from '@/lib/candlestickData';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dateLabel = (time: number) => new Date(time * 1000).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });

export default function StockPriceChart({ ticker }: { ticker: string }) {
  const { data: history, isLoading, isError, refetch } = useStockHistory(ticker, '1M');
  const [mode, setMode] = useState<'candles' | 'line'>('candles');
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candles = useMemo(() => toCandlesticks(history?.bars ?? []), [history]);
  const current = candles.find(c => c.time === hoveredTime) ?? candles[candles.length - 1];

  useEffect(() => {
    const element = container.current;
    if (!element || candles.length === 0) return;
    const styles = getComputedStyle(element);
    const color = (token: string) => `hsl(${styles.getPropertyValue(`--${token}`).trim()})`;
    const chart = createChart(element, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: color('card') }, textColor: color('muted-foreground'), fontFamily: styles.fontFamily },
      grid: { vertLines: { visible: false }, horzLines: { color: color('border') } },
      rightPriceScale: { borderColor: color('border') },
      timeScale: { borderColor: color('border'), timeVisible: false },
      localization: { priceFormatter: value => currency.format(value) },
      handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
    });
    chartRef.current = chart;
    if (mode === 'candles') {
      chart.addSeries(CandlestickSeries, {
        upColor: color('gain'), downColor: color('loss'), borderVisible: false,
        wickUpColor: color('gain'), wickDownColor: color('loss'),
      }).setData(candles);
    } else {
      chart.addSeries(LineSeries, { color: color('primary'), lineWidth: 2 }).setData(candles.map(c => ({ time: c.time, value: c.close })));
    }
    chart.timeScale().fitContent();
    chart.subscribeCrosshairMove(param => {
      setHoveredTime(typeof param.time === 'number' ? param.time : null);
    });
    return () => {
      chartRef.current = null;
      chart.remove();
    };
  }, [candles, mode]);

  return (
    <Card className="min-w-0">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Price History</CardTitle>
          <div className="flex items-center gap-1" role="group" aria-label="Chart style">
            <Button size="sm" variant={mode === 'candles' ? 'secondary' : 'ghost'} aria-pressed={mode === 'candles'} onClick={() => setMode('candles')} className="gap-1.5">
              <CandlestickChart className="h-4 w-4" />Candles
            </Button>
            <Button size="sm" variant={mode === 'line' ? 'secondary' : 'ghost'} aria-pressed={mode === 'line'} onClick={() => setMode('line')} className="gap-1.5">
              <ChartLine className="h-4 w-4" />Line
            </Button>
            <Tooltip>
              <TooltipTrigger asChild><Button size="icon" variant="ghost" aria-label="Reset chart zoom" className="h-8 w-8" onClick={() => chartRef.current?.timeScale().fitContent()} disabled={!candles.length}><RotateCcw className="h-4 w-4" /></Button></TooltipTrigger>
              <TooltipContent>Reset chart zoom</TooltipContent>
            </Tooltip>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Daily bars · Alpaca IEX</p>
      </CardHeader>
      <CardContent className="min-w-0">
        <div className="min-h-16 pb-3 text-xs font-mono" aria-live="off">
          {current && <>
            <p className="text-muted-foreground mb-1.5">{dateLabel(current.time)} · ET</p>
            <dl className="flex flex-wrap gap-x-4 gap-y-1">
              {([['O', current.open], ['H', current.high], ['L', current.low], ['C', current.close]] as const).map(([label, value]) => (
                <div key={label} className="flex gap-1"><dt className="text-muted-foreground">{label}</dt><dd>{currency.format(value)}</dd></div>
              ))}
            </dl>
          </>}
        </div>
        <div className="relative h-[300px] w-full min-w-0" role="img" aria-label={`${ticker} daily ${mode === 'candles' ? 'candlestick' : 'line'} price chart`}>
          <div ref={container} className="h-full w-full" />
          {!candles.length && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-card text-sm text-muted-foreground" role="status">
            <p>{isLoading ? 'Loading price history…' : isError ? 'Price history unavailable' : 'No price history available'}</p>
            {isError && <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>}
          </div>}
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>Historical bars · Prices may be delayed</span>
          <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">Charts by TradingView</a>
        </div>
      </CardContent>
    </Card>
  );
}