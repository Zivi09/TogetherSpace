import React, { useState } from 'react';
import { Compass, Copy, LogOut, Moon, RefreshCw, Sun, UserPlus, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SpaceType } from '../types';

export const SettingsView: React.FC<{ onStartTour?: () => void }> = ({ onStartTour }) => {
  const {
    theme,
    toggleTheme,
    displayName,
    updateDisplayName,
    email,
    isGuest,
    signIn,
    signUp,
    signOut,
    spaces,
    activeSpace,
    createSpace,
    joinSpaceByCode,
    leaveSpace,
    regenerateInviteCode,
  } = useApp();

  const [nameInput, setNameInput] = useState(displayName);
  const [spaceName, setSpaceName] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceType>('Couple');
  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const err =
      authMode === 'signin'
        ? await signIn(authEmail, authPass)
        : await signUp(authEmail, authPass, authName);
    if (err) setAuthError(err);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 28 }}>Spaces & Settings</h1>
        <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Manage your shared spaces, invite codes, appearance, and account.
        </p>
      </div>

      {/* Appearance & Profile */}
      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Appearance</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              {theme === 'light' ? 'Warm Linen (Light)' : 'Warm Espresso (Dark)'}
            </span>
            <button className="btn" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              Switch to {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Your Name</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
            <button className="btn btn-primary" onClick={() => updateDisplayName(nameInput)}>Save</button>
          </div>
        </div>
      </div>

      {/* Create / Join Space */}
      <div className="grid-2">
        <form
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!spaceName.trim()) return;
            createSpace(spaceName, spaceType);
            setSpaceName('');
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>Create a Shared Space</h2>
          <input className="input" placeholder="Space name (e.g. Family, Weekend Crew)" value={spaceName} onChange={(e) => setSpaceName(e.target.value)} />
          <select className="select" value={spaceType} onChange={(e) => setSpaceType(e.target.value as SpaceType)}>
            <option value="Couple">Couple</option>
            <option value="Family">Family</option>
            <option value="Friends">Friends</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
          <button className="btn btn-primary" type="submit"><Users size={15} /> Create Space</button>
        </form>

        <form
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            const res = joinSpaceByCode(joinCode);
            setJoinMsg(res.message);
            if (res.ok) setJoinCode('');
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>Join with 6-Digit Code</h2>
          <input className="input" maxLength={6} placeholder="e.g. 482910" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} />
          <button className="btn" type="submit"><UserPlus size={15} /> Join Space</button>
          {joinMsg && <span style={{ fontSize: 13, color: 'var(--primary)' }}>{joinMsg}</span>}
        </form>
      </div>

      {/* Active Space Details */}
      {activeSpace && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>{activeSpace.name}</h2>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{activeSpace.type} · {activeSpace.members.length} members</span>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="space-badge" style={{ fontSize: 13, padding: '5px 12px' }}>Code: {activeSpace.inviteCode}</span>
              <button className="btn btn-sm" onClick={() => navigator.clipboard?.writeText(activeSpace.inviteCode)} title="Copy code">
                <Copy size={14} />
              </button>
              <button className="btn btn-sm" onClick={() => regenerateInviteCode(activeSpace.id)} title="Regenerate code">
                <RefreshCw size={14} />
              </button>
              <button className="btn btn-sm" onClick={() => leaveSpace(activeSpace.id)} style={{ color: 'var(--error)' }}>
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Demo / Tour */}
      {onStartTour && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Interactive Guided Tour</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Walk through Spaces, Universal Search, and the All Spaces Dashboard.
            </p>
          </div>
          <button className="btn btn-primary" onClick={onStartTour}>
            <Compass size={15} /> Start Demo
          </button>
        </div>
      )}

      {/* Account / Guest Mode */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Account & Sync</h2>
        {isGuest ? (
          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              You’re currently in <strong>Guest Mode</strong> (saved locally in this browser). Sign in or create an account to sync across devices.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className={`pill ${authMode === 'signin' ? 'active' : ''}`} onClick={() => setAuthMode('signin')}>Sign In</button>
              <button type="button" className={`pill ${authMode === 'signup' ? 'active' : ''}`} onClick={() => setAuthMode('signup')}>Create Account</button>
            </div>
            {authMode === 'signup' && (
              <input className="input" placeholder="Display name" value={authName} onChange={(e) => setAuthName(e.target.value)} />
            )}
            <input className="input" type="email" placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
            <input className="input" type="password" placeholder="Password" value={authPass} onChange={(e) => setAuthPass(e.target.value)} required />
            {authError && <span style={{ fontSize: 13, color: 'var(--error)' }}>{authError}</span>}
            <button className="btn btn-primary" type="submit">{authMode === 'signin' ? 'Sign In' : 'Create Account'}</button>
          </form>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{displayName}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{email}</div>
            </div>
            <button className="btn" onClick={signOut}><LogOut size={15} /> Sign Out</button>
          </div>
        )}
      </div>

      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
        Spaces saved in this browser: {spaces.length + 1} (including Personal Space)
      </div>
    </div>
  );
};
