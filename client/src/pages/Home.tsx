import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  // If authenticated, redirect to dashboard
  if (isAuthenticated && user) {
    setLocation("/dashboard");
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <p className="text-white text-xl">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-bold text-white mb-4">Elite AI Trading Agent</h1>
        <p className="text-xl text-slate-300 mb-8">
          Institutional-grade Forex & Crypto analysis with Smart Money Concepts, multi-timeframe analysis, and strict risk management.
        </p>
        <div className="space-y-4">
          <p className="text-slate-400 mb-8">Sign in to access your trading dashboard and AI-powered analysis tools.</p>
          <Button
            onClick={() => {
              window.location.href = getLoginUrl();
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
          >
            Sign In with Manus
          </Button>
        </div>
      </div>
    </div>
  );
}
