import anleitungMd from '../../ipad-swift/ANLEITUNG-IPAD.md?raw';
import projectYml from '../../ipad-swift/project.yml?raw';
import setupXcodeCommand from '../../ipad-swift/setup-xcode.command?raw';
import playgroundsPackageSwift from '../../ipad-swift/Playgrounds-Package.swift?raw';

import modelsSwift from '../../ipad-swift/Shared/DeskMiiModels.swift?raw';
import storeSwift from '../../ipad-swift/Shared/DeskMiiStore.swift?raw';
import intentsSwift from '../../ipad-swift/Shared/DeskMiiIntents.swift?raw';
import rendererSwift from '../../ipad-swift/Shared/DeskMiiRenderer.swift?raw';

import appSwift from '../../ipad-swift/DeskMiiApp/DeskMiiApp.swift?raw';
import engineSwift from '../../ipad-swift/DeskMiiApp/DeskMiiEngine.swift?raw';
import pipSwift from '../../ipad-swift/DeskMiiApp/DeskMiiPiPController.swift?raw';
import stageSwift from '../../ipad-swift/DeskMiiApp/DeskMiiStageView.swift?raw';
import studioSwift from '../../ipad-swift/DeskMiiApp/WiiMiiStudioView.swift?raw';
import appInfoPlist from '../../ipad-swift/DeskMiiApp/Info.plist?raw';
import appEntitlements from '../../ipad-swift/DeskMiiApp/DeskMiiApp.entitlements?raw';

import widgetSwift from '../../ipad-swift/DeskMiiWidget/DeskMiiWidget.swift?raw';
import widgetInfoPlist from '../../ipad-swift/DeskMiiWidget/Info.plist?raw';
import widgetEntitlements from '../../ipad-swift/DeskMiiWidget/DeskMiiWidget.entitlements?raw';

export interface SwiftSourceFileEntry {
  id: string;
  label: string;
  target: 'Shared' | 'iPad App' | 'Homescreen Widget' | 'Setup';
  zipPath: string;
  content: string;
  executable?: boolean;
}

export const IPAD_SWIFT_PREVIEW_FILES: SwiftSourceFileEntry[] = [
  {
    id: 'models',
    label: 'DeskMiiModels.swift',
    target: 'Shared',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiModels.swift',
    content: modelsSwift,
  },
  {
    id: 'store',
    label: 'DeskMiiStore.swift',
    target: 'Shared',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiStore.swift',
    content: storeSwift,
  },
  {
    id: 'intents',
    label: 'DeskMiiIntents.swift',
    target: 'Shared',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiIntents.swift',
    content: intentsSwift,
  },
  {
    id: 'renderer',
    label: 'DeskMiiRenderer.swift',
    target: 'Shared',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiRenderer.swift',
    content: rendererSwift,
  },
  {
    id: 'app',
    label: 'DeskMiiApp.swift',
    target: 'iPad App',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiApp.swift',
    content: appSwift,
  },
  {
    id: 'engine',
    label: 'DeskMiiEngine.swift',
    target: 'iPad App',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiEngine.swift',
    content: engineSwift,
  },
  {
    id: 'pip',
    label: 'DeskMiiPiPController.swift',
    target: 'iPad App',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiPiPController.swift',
    content: pipSwift,
  },
  {
    id: 'stage',
    label: 'DeskMiiStageView.swift',
    target: 'iPad App',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiStageView.swift',
    content: stageSwift,
  },
  {
    id: 'studio',
    label: 'WiiMiiStudioView.swift',
    target: 'iPad App',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/WiiMiiStudioView.swift',
    content: studioSwift,
  },
  {
    id: 'widget',
    label: 'DeskMiiWidget.swift',
    target: 'Homescreen Widget',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiWidget/DeskMiiWidget.swift',
    content: widgetSwift,
  },
  {
    id: 'projectYml',
    label: 'project.yml (XcodeGen)',
    target: 'Setup',
    zipPath: 'DeskMii-iPad-Swift/DeskMii-Xcode/project.yml',
    content: projectYml,
  },
  {
    id: 'readme',
    label: 'ANLEITUNG-IPAD.md',
    target: 'Setup',
    zipPath: 'DeskMii-iPad-Swift/ANLEITUNG-IPAD.md',
    content: anleitungMd,
  },
];

interface ZipFileInput {
  path: string;
  content: string;
  executable?: boolean;
}

function buildAllZipEntries(): ZipFileInput[] {
  return [
    { path: 'DeskMii-iPad-Swift/ANLEITUNG-IPAD.md', content: anleitungMd },

    // Weg A: Vollständiges Xcode-Projekt (App + interaktives iPad Homescreen-Widget + PiP)
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/project.yml', content: projectYml },
    {
      path: 'DeskMii-iPad-Swift/DeskMii-Xcode/setup-xcode.command',
      content: setupXcodeCommand,
      executable: true,
    },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiModels.swift', content: modelsSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiStore.swift', content: storeSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiIntents.swift', content: intentsSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/Shared/DeskMiiRenderer.swift', content: rendererSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiApp.swift', content: appSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiEngine.swift', content: engineSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiPiPController.swift', content: pipSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiStageView.swift', content: stageSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/WiiMiiStudioView.swift', content: studioSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/Info.plist', content: appInfoPlist },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiApp/DeskMiiApp.entitlements', content: appEntitlements },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiWidget/DeskMiiWidget.swift', content: widgetSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiWidget/Info.plist', content: widgetInfoPlist },
    { path: 'DeskMii-iPad-Swift/DeskMii-Xcode/DeskMiiWidget/DeskMiiWidget.entitlements', content: widgetEntitlements },

    // Weg B: Direkt auf dem iPad ohne Mac via Apple Swift Playgrounds
    // (Ohne DeskMiiIntents.swift, da AppIntents in Swift Playgrounds ohne Xcode-Metadata-Phase nicht kompiliert)
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/Package.swift', content: playgroundsPackageSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiModels.swift', content: modelsSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiStore.swift', content: storeSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiRenderer.swift', content: rendererSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiApp.swift', content: appSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiEngine.swift', content: engineSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiPiPController.swift', content: pipSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/DeskMiiStageView.swift', content: stageSwift },
    { path: 'DeskMii-iPad-Swift/DeskMii-Playgrounds.swiftpm/WiiMiiStudioView.swift', content: studioSwift },
  ];
}

// Standard IEEE 802.3 CRC-32 table
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createStoredZipBlob(files: ZipFileInput[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression: STORE
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5621, true); // mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 0x031e, true); // version made by: Unix (3) + ZIP 3.0
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5621, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    // Unix permissions: 0100755 for executable scripts, 0100644 for normal files
    const unixMode = file.executable ? 0o100755 : 0o100644;
    cv.setUint32(38, (unixMode << 16) >>> 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => u.buffer as ArrayBuffer),
    ...centralParts.map((u) => u.buffer as ArrayBuffer),
    endRecord.buffer as ArrayBuffer,
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

export function downloadIPadSwiftZip(): void {
  const blob = createStoredZipBlob(buildAllZipEntries());
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'DeskMii-iPad-Swift.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
