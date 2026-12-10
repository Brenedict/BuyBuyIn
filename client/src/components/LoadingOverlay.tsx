import CircularProgress from "@mui/material/CircularProgress";

export function LoadingOverlay() {
    return (
        <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-dark/40 backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-3 px-8 py-6 rounded-xl bg-off-white card-drop-shadow border border-brown/10">
                <CircularProgress size={48} thickness={4} sx={{ color: "var(--color-crimson)" }} />
                <span className="text-sm text-brown font-sans-flex font-bold">Loading...</span>
            </div>
        </div>
    );
}
