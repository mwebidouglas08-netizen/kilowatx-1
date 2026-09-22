'use client';
import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { meterStore } from '@/lib/meterStore';

export function SpendingTrendsChart() {
  const [chartData, setChartData] = useState<{ month: string; consumption: number; spending: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const meters = await meterStore.getAllMeters();
        if (meters.length === 0) {
          setChartData([]);
          setLoading(false);
          return;
        }

        const meterId = meters[0].id;
        const monthlyData = await meterStore.getMonthlyConsumption(meterId, 6);
        const costPerKwh = 22.5;

        const data = monthlyData.map((summary) => {
          const date = new Date(summary.period.split(' to ')[0]);
          const monthName = date.toLocaleDateString('en-US', { month: 'short' });
          return {
            month: monthName,
            consumption: summary.total_kwh,
            spending: summary.total_kwh * costPerKwh,
          };
        }).reverse();

        setChartData(data);
      } catch (error) {
        console.error('Failed to fetch spending data:', error);
        setChartData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const unsub = meterStore.subscribe(fetchData);
    return unsub;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (chartData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
        <p className="text-sm font-medium">No spending data yet</p>
        <p className="text-xs mt-1">Record meter readings to see spending trends.</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis yAxisId="left" orientation="left" stroke="#3b82f6" />
        <YAxis yAxisId="right" orientation="right" stroke="#10b981" />
        <Tooltip />
        <Legend />
        <Line yAxisId="left" type="monotone" dataKey="consumption" stroke="#3b82f6" name="Consumption (kWh)" strokeDasharray="5 5" />
        <Line yAxisId="right" type="monotone" dataKey="spending" stroke="#10b981" name="Spending (KES)" strokeDasharray="5 5" />
      </LineChart>
    </ResponsiveContainer>
  );
}
