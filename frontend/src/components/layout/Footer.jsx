import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#070A14]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo to="/" />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Voxora AI is an intelligent speech coaching platform built to help
              professionals, founders, and speakers master pacing, clarity, and
              vocal confidence through objective acoustic and linguistic feedback.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <a href="#features" className="transition hover:text-white">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#benefits" className="transition hover:text-white">
                  Benefits
                </a>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-white">
                  Dashboard Preview
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Account</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="transition hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="transition hover:text-white">
                  Reset Password
                </Link>
              </li>
              <li>
                <Link to="/settings" className="transition hover:text-white">
                  Privacy &amp; Settings
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Voxora AI. All rights reserved.</p>
          <p>Powered by Whisper, Librosa, NLTK, LanguageTool &amp; Supabase</p>
        </div>
      </div>
    </footer>
  );
}
