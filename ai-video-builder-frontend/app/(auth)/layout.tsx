export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090f] p-4">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-violet-700/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-purple-800/8 blur-3xl" />
      </div>
      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600 mb-4">
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6 text-white">
              <path
                d="M15 10l4.553-2.277A2 2 0 0122 9.5v5a2 2 0 01-2.447 1.949L15 14M2 8.5A2.5 2.5 0 014.5 6h8A2.5 2.5 0 0115 8.5v7A2.5 2.5 0 0112.5 18h-8A2.5 2.5 0 012 15.5v-7z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white">AdGen AI</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Turn copy into video ads with AI
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
