export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col lg:flex-row justify-between gap-4">
          <div className="space-y-3">
            <div className="h-8 w-64 bg-gray-200 rounded-lg shimmer"></div>
            <div className="h-4 w-48 bg-gray-200 rounded-lg shimmer"></div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-32 bg-gray-200 rounded-full shimmer"></div>
          </div>
        </div>

        {/* Card skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between">
                <div className="h-4 w-24 bg-gray-200 rounded shimmer"></div>
                <div className="h-8 w-8 bg-gray-200 rounded-lg shimmer"></div>
              </div>
              <div className="h-8 w-20 bg-gray-200 rounded mt-4 shimmer"></div>
            </div>
          ))}
        </div>

        {/* Chart skeleton */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="h-5 w-40 bg-gray-200 rounded mb-4 shimmer"></div>
          <div className="h-64 w-full bg-gray-100 rounded-lg shimmer relative overflow-hidden">
            <div className="absolute inset-0 flex items-end justify-around px-4 pb-4">
              {[40, 65, 50, 80, 35, 70, 55, 75, 45, 60].map((h, i) => (
                <div key={i} className="w-8 bg-gray-200 rounded-t shimmer" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
