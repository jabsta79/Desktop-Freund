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

const WII_SUBTAB_ACTIVE =
  'border-[3px] border-[#006B4F] bg-gradient-to-b from-[#23CE9D] via-[#009F76] to-[#00825F] text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45)]';
const WII_SUBTAB_IDLE =
  'border-[3px] border-[#7E9096] bg-gradient-to-b from-[#C7D2D6] via-[#B1BFC4] to-[#9AAAB0] text-[#324147] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55)] hover:from-[#D5DFE2] hover:to-[#A8B7BC]';
const WII_EMERALD_BTN =
  'border-[3px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] text-white shadow-[0_3px_0_rgba(0,90,66,0.24),inset_0_1.5px_0_rgba(255,255,255,0.5)] hover:brightness-105 active:translate-y-[1px]';
const WII_SILVER_BTN =
  'border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white via-[#F1F5F7] to-[#DCE5E8] text-[#35454B] shadow-[0_2px_0_rgba(74,94,102,0.18),inset_0_1px_0_#FFFFFF] hover:border-[#00A87D]';
const WII_WHITE_WELL =
  'rounded-[18px] border-2 border-[#BFCED3] bg-white p-4 shadow-[inset_0_2px_4px_rgba(68,88,96,0.06)]';

export const IPadSwiftModal: React.FC<IPadSwiftModalProps> = ({ onClose }) => {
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

  return (
    <div
      data-ui-interactive="true"
      data-ui-priority="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DeskMii für MacBook & iPad (Swift)"
    >
      <div className="wii-scanlines flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-[3px] border-[#7E9096] text-[#34444A] shadow-[0_24px_60px_rgba(24,44,52,0.34)]">
        {/* Classic Wii Channel Header */}
        <div className="flex items-center justify-between border-b-[3px] border-[#82949A] bg-gradient-to-b from-[#FFFFFF] via-[#F0F6F8] to-[#DCE6E9] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[2.5px] border-[#006B4F] bg-gradient-to-b from-[#2AD3A1] via-[#00A57A] to-[#008863] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
              <Laptop className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D3C42]">
                DeskMii für MacBook &amp; iPad (Natives Swift)
              </h2>
              <p className="text-xs font-medium text-[#5A6D74]">
                macOS: Echtes transparentes Desktop-Overlay &amp; echte Fenster-Kletter-KI · iPad: Widget &amp; PiP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-[11px] border-[2.5px] border-[#7E9096] bg-gradient-to-b from-white to-[#DCE5E8] text-[#43545B] transition-all hover:border-[#00A87D] cursor-pointer"
            aria-label="Schließen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-sm">
          {/* Primary Hero: MacBook Echtes Desktop-Overlay */}
          <div className={WII_WHITE_WELL}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#2D3C42]">
                  MacBook — Echtes transparentes Desktop-Overlay (Empfohlen)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#55686F]">
                  Läuft <strong className="text-[#2D3C42]">wirklich frei &amp; transparent</strong> auf
                  deinem echten macOS-Desktop &amp; Dock, klettert auf echte Safari/Finder/Notizen-Fenster
                  und reagiert auf echtes Tippen.{' '}
                  <strong className="text-[#2D3C42]">Kein Xcode nötig!</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={downloadMacOSSwiftZip}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-[12px] px-4 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${WII_EMERALD_BTN}`}
              >
                <Download className="h-4 w-4" />
                DeskMii-macOS-Swift.zip laden
              </button>
            </div>
          </div>

          {/* Wii Sub-Tabs */}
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
                  className={`inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    active ? WII_SUBTAB_ACTIVE : WII_SUBTAB_IDLE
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
            <div className={`${WII_WHITE_WELL} space-y-3 text-xs leading-relaxed`}>
              <p className="font-bold text-[#2D3C42]">
                In 20 Sekunden auf deinem MacBook starten (macOS 13 Ventura oder neuer, Apple Silicon &amp; Intel):
              </p>
              <ol className="list-decimal space-y-2 pl-4 text-[#53666D]">
                <li>
                  <strong className="text-[#2D3C42]">ZIP laden &amp; entpacken:</strong>{' '}
                  Lade <code>DeskMii-macOS-Swift.zip</code> herunter und entpacke sie per Doppelklick im Finder.
                </li>
                <li>
                  <strong className="text-[#2D3C42]">1-Klick-Start:</strong>{' '}
                  Klicke im Ordner mit <strong>Rechtsklick → Öffnen</strong> auf{' '}
                  <code>DeskMii-Starten.command</code> (beim ersten Mal auf <em>„Öffnen“</em> bestätigen).
                  Das Skript baut automatisch eine echte <code>DeskMii.app</code> und startet sie direkt über deinem Desktop!
                </li>
                <li>
                  <strong className="text-[#2D3C42]">Fertig &amp; dauerhaft nutzen:</strong>{' '}
                  Ab dem zweiten Start kannst du einfach direkt <code>DeskMii.app</code> doppelklicken (oder in deinen{' '}
                  <strong>Programme</strong>-Ordner ziehen). Dein Mii klettert sofort auf Safari, Finder, Notizen usw.
                </li>
                <li>
                  <strong className="text-[#2D3C42]">Optional – Tipp-Erkennung (4 $ beim Schreiben):</strong>{' '}
                  Für die Arbeitsanimation beim Schreiben in anderen Apps einfach per Rechtsklick auf den Mii →{' '}
                  <strong>„Tipp-Erkennung aktivieren“</strong> klicken und <strong>DeskMii</strong> in den macOS{' '}
                  <em>Bedienungshilfen</em> freigeben.
                </li>
              </ol>
            </div>
          )}

          {/* Tab 2: iPad Xcode */}
          {activeTab === 'xcode' && (
            <div className={`${WII_WHITE_WELL} space-y-3 text-xs leading-relaxed`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold text-[#2D3C42]">
                  iPadOS-Projekt (App + interaktives Homescreen-Widget + PiP):
                </p>
                <button
                  type="button"
                  onClick={downloadIPadSwiftZip}
                  className={`inline-flex items-center gap-1.5 rounded-[11px] px-3.5 py-1.5 text-xs font-bold cursor-pointer ${WII_EMERALD_BTN}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  DeskMii-iPad-Swift.zip laden
                </button>
              </div>
              <div className="flex gap-2 rounded-[12px] border-2 border-[#E7C98A] bg-[#FFFBEB] p-2.5 text-[11px] text-[#6B5420]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D48009]" />
                <span>
                  Hinweis: Apple erlaubt auf dem iPad grundsätzlich keine transparenten Overlays über dem Homescreen (nur Widget + PiP-Box). Für echtes freies Herumlaufen über Fenstern nutze den MacBook-Tab!
                </span>
              </div>
              <ol className="list-decimal space-y-2 pl-4 text-[#53666D]">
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
            <div className={`${WII_WHITE_WELL} space-y-3 text-xs leading-relaxed`}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-bold text-[#2D3C42]">
                  Direkt auf dem iPad via Swift Playgrounds:
                </p>
                <button
                  type="button"
                  onClick={downloadIPadSwiftZip}
                  className={`inline-flex items-center gap-1.5 rounded-[11px] px-3.5 py-1.5 text-xs font-bold cursor-pointer ${WII_EMERALD_BTN}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  DeskMii-iPad-Swift.zip laden
                </button>
              </div>
              <ol className="list-decimal space-y-2 pl-4 text-[#53666D]">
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
            <div className="overflow-hidden rounded-[18px] border-2 border-[#BFCED3] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#D2DFE3] bg-[#F2F7F9] px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchCodePlatform('macos')}
                    className={`rounded-[9px] px-3 py-1 text-[11px] font-bold cursor-pointer ${
                      codePlatform === 'macos'
                        ? WII_SUBTAB_ACTIVE
                        : WII_SILVER_BTN
                    }`}
                  >
                    macOS (Overlay)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchCodePlatform('ipad')}
                    className={`rounded-[9px] px-3 py-1 text-[11px] font-bold cursor-pointer ${
                      codePlatform === 'ipad'
                        ? WII_SUBTAB_ACTIVE
                        : WII_SILVER_BTN
                    }`}
                  >
                    iPad (Swift)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`inline-flex items-center gap-1 rounded-[9px] px-3 py-1 text-[11px] font-bold cursor-pointer ${WII_SILVER_BTN}`}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#009970]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Kopiert' : 'Kopieren'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-[#D9E4E8] bg-white px-3 py-2">
                {previewList.map((file) => {
                  const active = file.id === selectedFile.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => setSelectedFileId(file.id)}
                      className={`rounded-[9px] px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'border-2 border-[#006B4F] bg-[#00A57A] text-white'
                          : 'border-2 border-[#BCCAD0] bg-[#F5F9FA] text-[#43545B] hover:border-[#00A87D]'
                      }`}
                    >
                      {file.label}
                    </button>
                  );
                })}
              </div>

              <pre className="max-h-72 overflow-auto bg-[#1D2830] p-3 font-mono text-[11px] leading-relaxed text-[#E6F2F5]">
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Classic Wii Metallic Quit Footer */}
        <div className="flex items-center justify-end border-t-[3px] border-[#82949A] bg-gradient-to-b from-[#EEF4F6] to-[#D6E1E5] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[12px] border-[3px] border-[#48575C] bg-gradient-to-b from-[#A8B7BC] via-[#809298] to-[#67787E] px-6 py-2 text-sm font-bold text-white shadow-[0_3px_0_rgba(40,56,62,0.25),inset_0_1.5px_0_rgba(255,255,255,0.52)] [text-shadow:0_1px_2px_rgba(24,36,40,0.82)] transition-all hover:brightness-105 active:translate-y-[1px] cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
