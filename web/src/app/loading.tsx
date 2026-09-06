export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center bg-gray-50">
      <div className="shimmer w-16 h-16 rounded-2xl bg-gradient-to-r from-blue-500 to-emerald-500 mb-6"></div>
      <div className="space-y-3 text-center">
        <div className="shimmer h-5 w-48 bg-gray-200 rounded-lg"></div>
        <div className="shimmer h-4 w-32 bg-gray-200 rounded-lg mx-auto"></div>
      </div>
    </div>
  );
}
