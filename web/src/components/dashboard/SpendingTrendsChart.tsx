'use client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const data = [
  { day: 'Mon', consumption: 12, spending: 1.8 },
  { day: 'Tue', consumption: 15, spending: 2.2 },
  { day: 'Wed', consumption: 10, spending: 1.5 },
  { day: 'Thu', consumption: 18, spending: 2.7 },
  { day: 'Fri', consumption: 14, spending: 2.1 },
  { day: 'Sat', consumption: 20, spending: 3.0 },
  { day: 'Sun', consumption: 16, spending: 2.4 },
];

export function SpendingTrendsChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="day" />
        <YAxis yAxisId="left" orientation="left" stroke="#3b82f6" />
        <YAxis yAxisId="right" orientation="right" stroke="#10b981" />
        <Tooltip />
        <Legend />
        <Line yAxisId="left" type="monotone" dataKey="consumption" stroke="#3b82f6" name="Consumption (kWh)" />
        <Line yAxisId="right" type="monotone" dataKey="spending" stroke="#10b981" name="Spending ($)" />
      </LineChart>
    </ResponsiveContainer>
  );
}
