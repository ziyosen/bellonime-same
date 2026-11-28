export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0b0b0f]">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-center gap-2 text-center">
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-4 w-4 text-[#f97316]"
          role="img"
          aria-label="NimeKita"
        >
          <path d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 2v2h2V5H7zm8 0v2h2V5h-2zM7 19v2h2v-2H7zm8 0v2h2v-2h-2zM10 9.5v5l4.5-2.5L10 9.5z" />
        </svg>
        <p className="text-sm text-slate-400">
          By: <span className="font-semibold text-slate-200">ZeinthHub Project</span>
          <span className="mx-1.5 text-slate-600">·</span>
          Powered by <span className="font-semibold text-[#f97316]">@Bleszh</span>
        </p>
      </div>
    </footer>
  );
}
