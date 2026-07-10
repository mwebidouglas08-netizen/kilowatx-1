export function LiveUsageCard({ title, value, icon }: any) {
  return (<div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
    <div className="flex justify-between"><p className="text-gray-500 text-sm">{title}</p>{icon}</div>
    <p className="text-2xl font-bold mt-2">{value}</p></div>);
}