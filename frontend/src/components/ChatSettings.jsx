import { useEffect } from 'react';
import { RiCheckLine, RiCloseLine, RiMoonLine, RiSunLine } from 'react-icons/ri';

const themes = [
  { id: 'dark', label: 'Dark', Icon: RiMoonLine },
  { id: 'light', label: 'Light', Icon: RiSunLine },
];

const accents = [
  { id: 'green', label: 'Green', color: '#19c37d' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'violet', label: 'Violet', color: '#7c3aed' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
  { id: 'amber', label: 'Amber', color: '#b45309' },
];

const ChatSettings = ({ theme, accent, onThemeChange, onAccentChange, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-settings-title"
        className="w-full max-w-md rounded-2xl border border-[#3f3f3f] bg-[#212121] p-5 text-[#ececf1] shadow-2xl shadow-black/40"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 id="chat-settings-title" className="text-lg font-semibold">Appearance</h2>
            <p className="mt-1 text-sm text-[#8e8ea0]">Customize your chat workspace.</p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-[#ececf1]"
            aria-label="Close appearance settings"
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        <fieldset className="mt-6">
          <legend className="mb-3 text-sm font-medium">Color mode</legend>
          <div className="grid grid-cols-2 gap-3">
            {themes.map(({ id, label, Icon }) => {
              const isSelected = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onThemeChange(id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                    isSelected
                      ? 'border-[#19c37d] bg-[#19c37d]/10 text-[#ececf1]'
                      : 'border-[#3f3f3f] bg-[#2a2a2a] text-[#c5c5d2] hover:bg-[#2f2f2f]'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                  {isSelected && <RiCheckLine className="ml-auto" size={17} />}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="mb-3 text-sm font-medium">Chat accent color</legend>
          <div className="flex flex-wrap gap-3">
            {accents.map((option) => {
              const isSelected = accent === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onAccentChange(option.id)}
                  aria-label={`${option.label} accent`}
                  aria-pressed={isSelected}
                  title={option.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 ${
                    isSelected ? 'border-[#ececf1]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: option.color }}
                >
                  {isSelected && <RiCheckLine size={18} className="chat-accent-check text-white" />}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>
    </div>
  );
};

export default ChatSettings;
