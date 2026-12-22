import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogOut, Save, Shield, Trash2, User } from 'lucide-react';
import GlassCard from '../../components/common/GlassCard';
import Badge from '../../components/common/Badge';
import PageTransition from '../../components/common/PageTransition';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { deleteAllUserSessions } from '../../services/speechService';

export default function ProfileSettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [role, setRole] = useState(user?.role || '');
  const [targetWpm, setTargetWpm] = useState(user?.targetWpm || 145);
  const [speakingGoal, setSpeakingGoal] = useState(
    user?.speakingGoal || 'Executive & Keynote Clarity'
  );

  const [storeAudioConsent, setStoreAudioConsent] = useState(
    user?.storeAudioConsent ?? true
  );
  const [autoDeleteAfterDays, setAutoDeleteAfterDays] = useState(
    user?.autoDeleteDays || '30'
  );
  const [weeklyDigest, setWeeklyDigest] = useState(user?.weeklyDigest ?? true);
  const [saving, setSaving] = useState(false);
  const [confirmClearData, setConfirmClearData] = useState(false);
  const [clearingData, setClearingData] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim() || user?.fullName,
        role: role.trim(),
        targetWpm: Number(targetWpm) || 145,
        speakingGoal,
        storeAudioConsent,
        autoDeleteDays: autoDeleteAfterDays,
        weeklyDigest,
      });
      showToast({
        title: 'Profile saved',
        description: 'Your speaker profile and privacy preferences were updated in Supabase.',
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err?.message || 'Could not update profile.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast({
        title: 'Signed out',
        description: 'You have been logged out of Voxora AI.',
        type: 'info',
      });
      navigate('/login', { replace: true });
    } catch (err) {
      showToast({
        title: 'Sign out error',
        description: err?.message || 'Unable to sign out.',
        type: 'error',
      });
    }
  };

  return (
    <PageTransition>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Profile &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your speaker profile, coaching targets, and audio privacy controls.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="btn-secondary border-rose-500/30 text-rose-300 hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-2.5">
            <User className="h-5 w-5 text-violet-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Speaker Profile
            </h2>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="input-dark cursor-not-allowed opacity-60"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Product Lead"
                  className="input-dark"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Target Speaking Speed (WPM)
                </label>
                <input
                  type="number"
                  min={80}
                  max={240}
                  value={targetWpm}
                  onChange={(e) => setTargetWpm(e.target.value)}
                  className="input-dark"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Primary Coaching Goal
              </label>
              <input
                type="text"
                value={speakingGoal}
                onChange={(e) => setSpeakingGoal(e.target.value)}
                className="input-dark"
              />
            </div>

            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </GlassCard>

        <div className="space-y-6 lg:col-span-5">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-400" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Privacy &amp; Audio Storage
                </h2>
              </div>
              <Badge variant="emerald">RLS Protected</Badge>
            </div>

            <div className="space-y-4">
              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <div>
                  <p className="text-sm font-medium text-white">
                    Save Audio Recordings Privately
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Store recordings in private Supabase Storage so you can replay them later.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={storeAudioConsent}
                  onChange={(e) => setStoreAudioConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-violet-500"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <div>
                  <p className="text-sm font-medium text-white">
                    Weekly Coaching Digest
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Receive a summary of your WPM and filler word progress.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={weeklyDigest}
                  onChange={(e) => setWeeklyDigest(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-violet-500"
                />
              </label>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Auto-delete Audio Files After
                </label>
                <select
                  value={autoDeleteAfterDays}
                  onChange={(e) => setAutoDeleteAfterDays(e.target.value)}
                  className="input-dark"
                >
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="never">Keep until I delete</option>
                </select>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="border-rose-500/20 p-6">
            <h3 className="font-display text-base font-semibold text-white">
              Data &amp; Account Controls
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Permanently delete all your speech sessions, feedback, and private audio recordings from Supabase.
            </p>
            {!confirmClearData ? (
              <button
                type="button"
                onClick={() => setConfirmClearData(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete All Speech History
              </button>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={clearingData}
                  onClick={async () => {
                    setClearingData(true);
                    try {
                      await deleteAllUserSessions(user?.id);
                      setConfirmClearData(false);
                      showToast({
                        title: 'History cleared',
                        description: 'All your speech sessions and audio files were deleted.',
                        type: 'success',
                      });
                    } catch (err) {
                      showToast({
                        title: 'Deletion failed',
                        description: err?.message || 'Unable to delete your speech history.',
                        type: 'error',
                      });
                    } finally {
                      setClearingData(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                >
                  {clearingData ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Confirm Permanent Delete
                </button>
                <button
                  type="button"
                  disabled={clearingData}
                  onClick={() => setConfirmClearData(false)}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </GlassCard>
        </div>
      </form>
    </PageTransition>
  );
}
