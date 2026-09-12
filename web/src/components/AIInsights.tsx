'use client';
import { useMemo } from 'react';
import { Brain, Sparkles, TrendingDown, TrendingUp, Zap, Clock } from 'lucide-react';
import { FadeInText } from '@/components/TextAnimation';

interface AIInsightsProps {
  consumptionData: number[];
  meterStatus: string;
  carbonSaved: number;
}

interface Insight {
  icon: any;
  text: string;
  color: string;
  bgColor: string;
}

export function AIInsights({ consumptionData, meterStatus, carbonSaved }: AIInsightsProps) {
  const insights = useMemo<Insight[]>(() => {
    const result: Insight[] = [];
    if (!consumptionData || consumptionData.length === 0) return result;

    const current = consumptionData[consumptionData.length - 1] || 0;
    const previous = consumptionData.length > 1 ? consumptionData[consumptionData.length - 2] : current;
    const avg = consumptionData.reduce((a, b) => a + b, 0) / consumptionData.length;
    const peak = Math.max(...consumptionData);

    if (previous > 0) {
      const change = ((current - previous) / previous) * 100;
      if (change < 0) {
        result.push({
          icon: TrendingDown,
          text: `Your consumption is ${Math.abs(change).toFixed(0)}% lower than the previous reading — great efficiency!`,
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-50 border-emerald-200',
        });
      } else {
        result.push({
          icon: TrendingUp,
          text: `Consumption rose ${change.toFixed(0)}% since last reading. Consider shifting heavy loads to off-peak hours.`,
          color: 'text-orange-600',
          bgColor: 'bg-orange-50 border-orange-200',
        });
      }
    }

    const monthlyProjection = (avg * 30 * 15).toFixed(0);
    const monthlySavings = ((avg * 0.85 * 30 * 15)).toFixed(0);
    result.push({
      icon: Sparkles,
      text: `At current rates, your estimated monthly spend is KES ${monthlyProjection}. Shifting to solar could save you up to KES ${monthlySavings}.`,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 border-blue-200',
    });

    result.push({
      icon: Clock,
      text: `Peak usage detected at ${peak.toFixed(1)} kW. Try running high-draw appliances between 11 AM–2 PM when solar generation is highest.`,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 border-purple-200',
    });

    if (carbonSaved > 0) {
      const treesEquivalent = (carbonSaved / 21).toFixed(1);
      result.push({
        icon: Zap,
        text: `You've saved ${carbonSaved.toFixed(1)} kg of CO₂ — equivalent to planting ${treesEquivalent} trees. Keep it up!`,
        color: 'text-green-600',
        bgColor: 'bg-green-50 border-green-200',
      });
    }

    if (meterStatus !== 'connected') {
      result.push({
        icon: Brain,
        text: 'Connect your IoT meter for real-time tracking and personalized energy-saving recommendations.',
        color: 'text-amber-600',
        bgColor: 'bg-amber-50 border-amber-200',
      });
    }

    return result.slice(0, 5);
  }, [consumptionData, meterStatus, carbonSaved]);

  if (insights.length === 0) return null;

  return (
    <div role="region" aria-label="AI Energy Insights" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-xl">
          <Brain className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="font-bold text-gray-900">AI Insights</h2>
          <p className="text-xs text-gray-500">Smart recommendations based on your usage</p>
        </div>
      </div>
      <div className="space-y-3">
        {insights.map((insight, idx) => (
          <FadeInText key={idx} delay={idx * 150}>
            <div role="article" className={`flex items-start gap-3 p-3 rounded-xl border ${insight.bgColor}`}>
              <insight.icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${insight.color}`} />
              <p className="text-sm text-gray-700 leading-relaxed">{insight.text}</p>
            </div>
          </FadeInText>
        ))}
      </div>
    </div>
  );
}
