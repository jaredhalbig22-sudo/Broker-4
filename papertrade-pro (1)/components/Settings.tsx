import React, { useState } from 'react';
import { User } from '../types';
import { checkUsernameAvailability, saveUser } from '../services/storageService';

interface SettingsProps {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser }) => {
  // Avatar State
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  // Profile State
  const [name, setName] = useState(user.name);
  const [isNameLoading, setIsNameLoading] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState(false);

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Avatar Generator
  const generateRandomAvatar = () => {
    const seed = Math.random().toString(36).substring(7);
    const randomStyle = Math.random() > 0.5 ? 'avataaars' : 'bottts';
    const newUrl = `https://api.dicebear.com/9.x/${randomStyle}/svg?seed=${seed}`;
    setAvatarUrl(newUrl);
    setUploadError(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2000000) { // Limit 2MB
        setUploadError("Bild ist zu groß (Max 2MB).");
        return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
        const base64String = reader.result as string;
        setAvatarUrl(base64String);
    };
    reader.readAsDataURL(file);
  };

  const saveAvatar = async () => {
    try {
        const updatedUser = { ...user, avatarUrl: avatarUrl };
        await saveUser(updatedUser);
        onUpdateUser(updatedUser);
        alert("Profilbild gespeichert!");
    } catch (e) {
        console.error(e);
        setUploadError("Fehler beim Speichern des Bildes.");
    }
  };

  const handleNameUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(false);

    if (name === user.name) return;
    if (name.length < 3) {
        setNameError("Name muss mindestens 3 Zeichen lang sein.");
        return;
    }

    setIsNameLoading(true);
    try {
        const isAvailable = await checkUsernameAvailability(name, user.id);
        if (!isAvailable) {
            setNameError("Dieser Benutzername ist bereits vergeben.");
            setIsNameLoading(false);
            return;
        }

        const updatedUser = { ...user, name: name };
        await saveUser(updatedUser);
        onUpdateUser(updatedUser);
        setNameSuccess(true);
    } catch (e) {
        setNameError("Fehler beim Speichern.");
    } finally {
        setIsNameLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
      e.preventDefault();
      setPasswordError(null);
      setPasswordSuccess(false);

      if (currentPassword !== user.password) {
          setPasswordError("Aktuelles Passwort ist falsch.");
          return;
      }

      if (newPassword.length < 4) {
          setPasswordError("Neues Passwort ist zu kurz (min 4 Zeichen).");
          return;
      }

      if (newPassword !== confirmPassword) {
          setPasswordError("Passwörter stimmen nicht überein.");
          return;
      }

      try {
          const updatedUser = { ...user, password: newPassword };
          await saveUser(updatedUser);
          onUpdateUser(updatedUser);
          setPasswordSuccess(true);
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
      } catch (e) {
          setPasswordError("Fehler beim Speichern.");
      }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in pb-20">
      <header>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Einstellungen</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Verwalte dein Profil und deine Sicherheit.</p>
      </header>

      {/* 1. Profile Picture */}
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 p-6 shadow-md">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            Profilbild
          </h3>
          
          <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden border-2 border-primary/20 shadow-lg shrink-0">
                  {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-gray-400">?</div>
                  )}
              </div>
              
              <div className="flex-1 w-full space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Eigenes Bild hochladen</label>
                    <label className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:border-primary transition-colors bg-gray-50 dark:bg-gray-900/50">
                        <div className="text-center">
                            <svg className="w-6 h-6 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                            <span className="text-sm text-gray-500">Klicken zum Hochladen</span>
                        </div>
                        <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                    </label>
                  </div>

                  {uploadError && <p className="text-red-500 text-xs">{uploadError}</p>}

                  <div className="flex items-center gap-2 my-2 text-xs text-gray-400 uppercase font-bold text-center w-full before:content-[''] before:flex-1 before:border-t before:border-gray-200 dark:before:border-gray-700 after:content-[''] after:flex-1 after:border-t after:border-gray-200 dark:after:border-gray-700">
                    ODER
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Bild URL (Optional)</label>
                    <input 
                        type="text" 
                        value={avatarUrl.startsWith('data:') ? '' : avatarUrl} // Hide huge base64 strings
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-primary"
                    />
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                      <button 
                        onClick={generateRandomAvatar}
                        className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
                      >
                        Zufallsbild
                      </button>
                      <button 
                        onClick={saveAvatar}
                        className="flex-1 px-4 py-2 bg-primary hover:bg-primaryDark text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-primary/20"
                      >
                        Speichern
                      </button>
                  </div>
              </div>
          </div>
      </div>

      {/* 2. Username */}
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 p-6 shadow-md">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            Benutzername
          </h3>
          
          <form onSubmit={handleNameUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Name</label>
                <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-lg px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>

              {nameError && <p className="text-red-500 text-sm">{nameError}</p>}
              {nameSuccess && <p className="text-green-500 text-sm">Name erfolgreich geändert!</p>}

              <button 
                type="submit"
                disabled={isNameLoading || name === user.name}
                className="w-full md:w-auto px-6 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isNameLoading ? 'Prüfe...' : 'Name Ändern'}
              </button>
          </form>
      </div>

      {/* 3. Security / Password */}
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 p-6 shadow-md">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            Sicherheit
          </h3>
          
          <form onSubmit={handlePasswordUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Aktuelles Passwort</label>
                <input 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-lg px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Neues Passwort</label>
                    <input 
                        type="password" 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-lg px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Bestätigen</label>
                    <input 
                        type="password" 
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-600 rounded-lg px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-primary"
                    />
                  </div>
              </div>

              {passwordError && <p className="text-red-500 text-sm">{passwordError}</p>}
              {passwordSuccess && <p className="text-green-500 text-sm">Passwort erfolgreich geändert!</p>}

              <button 
                type="submit"
                className="w-full md:w-auto px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold transition-all shadow-lg shadow-red-500/20"
              >
                Passwort Ändern
              </button>
          </form>
      </div>

    </div>
  );
};

export default Settings;