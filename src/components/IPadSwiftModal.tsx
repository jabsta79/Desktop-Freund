import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Info,
  Laptop,
  Tablet,
  X,
} from 'lucide-react';
import {
  downloadIPadSwiftZip,
  IPAD_SWIFT_PREVIEW_FILES,
} from '../utils/ipadSwiftZip';
import {
  downloadMacOSSwiftZip,
  MACOS_SWIFT_PREVIEW_FILES,
} from '../utils/macosSwiftZip';

interface IPadSwiftModalProps {
  darkMode?: boolean;
  onClose: () => void;
}

type GuideTab = 'macos' | 'xcode' | 'playgrounds' | 'code';

export const IPadSwiftModal: React.FC<IPadSwiftModalProps> = ({
  darkMode = true,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('macos');
  const [codePlatform, setCodePlatform] = useState<'macos' | 'ipad'>('macos');
  const [selectedFileId, setSelectedFileId] = useState<string>(
    MACOS_SWIFT_PREVIEW_FILES[0].id
  );
  const [copied, setCopied] = useState<boolean>(false);

  const previewList =
    codePlatform === 'macos'
      ? MACOS_SWIFT_PREVIEW_FILES
      : IPAD_SWIFT_PREVIEW_FILES;

  const selectedFile =
    previewList.find((f) => f.id === selectedFileId) ?? previewList[0];

  const handleSwitchCodePlatform = (platform: 'macos' | 'ipad') => {
    setCodePlatform(platform);
    const list =
      platform === 'macos'
        ? MACOS_SWIFT_PREVIEW_FILES
        : IPAD_SWIFT_PREVIEW_FILES;
    setSelectedFileId(list[0].id);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const panelBg = darkMode
    ? 'border-slate-700/90 bg-[#181B22] text-slate-100'
    : 'border-slate-300 bg-[#F8FAFC] text-slate-900';
  const headerBg = darkMode
    ? 'border-slate-800 bg-[#1F242E]'
    : 'border-slate-200 bg-white';
  const cardBg = darkMode
    ? 'border-slate-700/80 bg-[#202530]'
    : 'border-slate-200 bg-white';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      data-ui-interactive="true"
      data-ui-priority="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DeskMii für MacBook & iPad (Swift)"
    >
      <div
        className={`flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-2xl ${panelBg}`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-5 py-3.5 ${headerBg}`}
        >
          <div className="flex items-center gap-2.5">
            <Laptop
              className={`h-5 w-5 ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}
            />
            <div>
              <h2 className="text-base font-bold">
                DeskMii für MacBook &amp; iPad (Natives Swift)
              </h2>
              <p className={`text-xs ${mutedText}`}>
                macOS: Echtes transparentes Desktop-Overlay &amp; echte Fenster-Kletter-KI · iPad: Widget &amp; PiP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              darkMode
                ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {/* Primary Hero: MacBook Echtes Desktop-Overlay */}
          <div
            className={`rounded-xl border p-4 ${
              darkMode
                ? 'border-emerald-500/35 bg-emerald-950/30'
                : 'border-emerald-200 bg-emerald-50/85'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  MacBook — Echtes transparentes Desktop-Overlay (Empfohlen)
                </h3>
                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    darkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  Läuft <strong>wirklich frei &amp; transparent</strong> auf deinem echten macOS-Desktop &amp; Dock,
                  klettert auf echte Safari/Finder/Notizen-Fenster und reagiert auf echtes Tippen.{' '}
                  <strong>Kein Xcode nötig!</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={downloadMacOSSwiftZip}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  darkMode
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                <Download className="h-4 w-4" />
                DeskMii-macOS-Swift.zip laden
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'macos', label: 'MacBook (Echtes Overlay)', icon: Laptop },
                { id: 'xcode', label: 'iPad (Xcode + Widget)', icon: Tablet },
                { id: 'playgrounds', label: 'iPad (Playgrounds)', icon: Tablet },
                { id: 'code', label: 'Swift-Code ansehen', icon: Code2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? darkMode
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : darkMode
                        ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: MacBook Instructions */}
          {activeTab === 'macos' && (
            <div className={`space-y-3 rounded-xl border p-4 text-xs leading-relaxed ${cardBg}`}>
              <p className="font-bold">
                In 20 Sekunden auf deinem MacBook starten (macOS 13 Ventura oder neuer, Apple Silicon &amp; Intel):
              </p>
              <ol className={`list-decimal space-y-2 pl-4 ${mutedText}`}>
                <li>
                  <strong className={darkMode ? 'text-slate-100' : 'text-slate-900'}>
                    ZIP laden &amp; entpacken:
                  </strong>{' '}
                  Lade <code>DeskMii-macOS-Swift.zip</code> herunter und entpacke sie per Doppelklick im Finder.
                </li>
                <li>
                  <strong className={darkMode ? 'text-slate-100' : 'text-slate-900'}>
                    1-Klick-Start:
                  </strong>{' '}
                  Klicke im Ordner mit <strong>Rechtsklick → Öffnen</strong> auf{' '}
                  <code>DeskMii-Starten.command</code> (beim ersten Mal auf <em>„Öffnen“</em> bestätigen).
                  Das Skript baut automatisch eine echte <code>DeskMii.app</code> und startet sie direkt über deinem Desktop!
                </li>
                <li>
                  <strong className={darkMode ? 'text-slate-100' : 'text-slate-900'}>
                    Fertig &amp; dauerhaft nutzen:
                  </strong>{' '}
                  Ab dem zweiten Start kannst du einfach direkt <code>DeskMii.app</code> doppelklicken (oder in deinen{' '}
                  <strong>Programme</strong>-Ordner ziehen). Dein Mii klettert sofort auf Safari, Finder, Notizen usw.
                </li>
                <li>
                  <strong className={darkMode ? 'text-slate-100' : 'text-slate-900'}>
                    Optional – Tipp-Erkennung (4 $ beim Schreiben):
                  </strong>{' '}
                  Für die Arbeitsanimation beim Schreiben in anderen Apps einfach per Rechtsklick auf den Mii →{' '}
                  <strong>„Tipp-Erkennung aktivieren“</strong> klicken und <strong>DeskMii</strong> in den macOS{' '}
                  <em>Bedienungshilfen</em> freigeben.
                </li>
              </ol>
            </div>
          )}

          {/* Tab 2: iPad Xcode */}
          {activeTab === 'xcode' && (
            <div className={`space-y-3 rounded-xl border p-4 text-xs leading-relaxed ${cardBg}`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold">
                  iPadOS-Projekt (App + interaktives Homescreen-Widget + PiP):
                </p>
                <button
                  type="button"
                  onClick={downloadIPadSwiftZip}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    darkMode
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                  DeskMii-iPad-Swift.zip laden
                </button>
              </div>
              <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className={mutedText}>
                  Hinweis: Apple erlaubt auf dem iPad grundsätzlich keine transparenten Overlays über dem Homescreen (nur Widget + PiP-Box). Für echtes freies Herumlaufen über Fenstern nutze den MacBook-Tab!
                </span>
              </div>
              <ol className={`list-decimal space-y-2 pl-4 ${mutedText}`}>
                <li>
                  Entpacke <code>DeskMii-iPad-Swift.zip</code> auf deinem Mac und starte im Ordner{' '}
                  <code>DeskMii-Xcode</code> die Datei <code>setup-xcode.command</code>.
                </li>
                <li>
                  Wähle in Xcode bei beiden Targets (<code>DeskMiiApp</code> &amp; <code>DeskMiiWidget</code>) deine Apple-ID als Team und drücke <strong>Cmd+R</strong> aufs angeschlossene iPad.
                </li>
              </ol>
            </div>
          )}

          {/* Tab 3: iPad Playgrounds */}
          {activeTab === 'playgrounds' && (
            <div className={`space-y-3 rounded-xl border p-4 text-xs leading-relaxed ${cardBg}`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold">Direkt auf dem iPad via Swift Playgrounds:</p>
                <button
                  type="button"
                  onClick={downloadIPadSwiftZip}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    darkMode
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                  DeskMii-iPad-Swift.zip laden
                </button>
              </div>
              <ol className={`list-decimal space-y-2 pl-4 ${mutedText}`}>
                <li>
                  Entpacke <code>DeskMii-iPad-Swift.zip</code> in der Dateien-App auf dem iPad.
                </li>
                <li>
                  Öffne <code>DeskMii-Playgrounds.swiftpm</code> in Apples <strong>Swift Playgrounds</strong> App und tippe auf Play (▶).
                </li>
              </ol>
            </div>
          )}

          {/* Tab 4: Code Viewer */}
          {activeTab === 'code' && (
            <div className={`overflow-hidden rounded-xl border ${cardBg}`}>
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${
                  darkMode
                    ? 'border-slate-700/80 bg-slate-900/60'
                    : 'border-slate-200 bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchCodePlatform('macos')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      codePlatform === 'macos'
                        ? 'bg-emerald-500 text-slate-950'
                        : darkMode
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-white text-slate-700'
                    }`}
                  >
                    macOS (Overlay)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchCodePlatform('ipad')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      codePlatform === 'ipad'
                        ? 'bg-sky-500 text-slate-950'
                        : darkMode
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-white text-slate-700'
                    }`}
                  >
                    iPad (Swift)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    darkMode
                      ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'bg-white text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Kopiert' : 'Kopieren'}
                </button>
              </div>

              <div
                className={`flex flex-wrap gap-1.5 border-b px-3 py-2 ${
                  darkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                {previewList.map((file) => {
                  const active = file.id === selectedFile.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => setSelectedFileId(file.id)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? codePlatform === 'macos'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-sky-500 text-slate-950'
                          : darkMode
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-white text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {file.label}
                    </button>
                  );
                })}
              </div>

              <pre
                className={`max-h-72 overflow-auto p-3 font-mono text-[11px] leading-relaxed ${
                  darkMode
                    ? 'bg-[#12151C] text-slate-200'
                    : 'bg-slate-900 text-slate-100'
                }`}
              >
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-end border-t px-5 py-3 ${headerBg}`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              darkMode
                ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
