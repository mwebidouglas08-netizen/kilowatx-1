export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="relative mb-8">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 animate-pulse"></div>
        <div className="absolute inset-0 w-20 h-20 rounded-2xl border-4 border-blue-200 border-t-blue-600 animate-spin"></div>
      </div>
      <div className="space-y-4 text-center">
        <div className="h-6 w-56 bg-gray-200 rounded-full shimmer"></div>
        <div className="h-4 w-40 bg-gray-200 rounded-full shimmer mx-auto"></div>
        <div className="flex items-center gap-2 justify-center mt-4">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>
    </div>
  );
}
