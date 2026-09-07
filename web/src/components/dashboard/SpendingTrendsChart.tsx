'use client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const emptyData = [
  { day: 'Mon', consumption: 0, spending: 0 },
  { day: 'Tue', consumption: 0, spending: 0 },
  { day: 'Wed', consumption: 0, spending: 0 },
  { day: 'Thu', consumption: 0, spending: 0 },
  { day: 'Fri', consumption: 0, spending: 0 },
  { day: 'Sat', consumption: 0, spending: 0 },
  { day: 'Sun', consumption: 0, spending: 0 },
];

export function SpendingTrendsChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={emptyData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="day" />
        <YAxis yAxisId="left" orientation="left" stroke="#3b82f6" />
        <YAxis yAxisId="right" orientation="right" stroke="#10b981" />
        <Tooltip />
        <Legend />
        <Line yAxisId="left" type="monotone" dataKey="consumption" stroke="#3b82f6" name="Consumption (kWh)" strokeDasharray="5 5" />
        <Line yAxisId="right" type="monotone" dataKey="spending" stroke="#10b981" name="Spending ($)" strokeDasharray="5 5" />
      </LineChart>
    </ResponsiveContainer>
  );
}
