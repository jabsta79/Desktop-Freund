import anleitungMacMd from '../../macos-swift/ANLEITUNG-MACBOOK.md?raw';
import macPackageSwift from '../../macos-swift/Package.swift?raw';
import startCommand from '../../macos-swift/DeskMii-Starten.command?raw';

import macModelsSwift from '../../macos-swift/Sources/DeskMiiModels.swift?raw';
import macStoreSwift from '../../macos-swift/Sources/DeskMiiStore.swift?raw';
import macWindowTrackerSwift from '../../macos-swift/Sources/MacWindowTracker.swift?raw';
import macRendererSwift from '../../macos-swift/Sources/DeskMiiRenderer.swift?raw';
import macEngineSwift from '../../macos-swift/Sources/DeskMiiEngine.swift?raw';
import macOverlayViewSwift from '../../macos-swift/Sources/DeskMiiOverlayView.swift?raw';
import macStudioViewSwift from '../../macos-swift/Sources/WiiMiiStudioView.swift?raw';
import macPanelsSwift from '../../macos-swift/Sources/DeskMiiPanels.swift?raw';
import macAppSwift from '../../macos-swift/Sources/DeskMiiMacApp.swift?raw';

export interface MacSwiftPreviewFile {
  id: string;
  label: string;
  content: string;
}

export const MACOS_SWIFT_PREVIEW_FILES: MacSwiftPreviewFile[] = [
  { id: 'mac_app', label: 'DeskMiiMacApp.swift', content: macAppSwift },
  { id: 'mac_tracker', label: 'MacWindowTracker.swift', content: macWindowTrackerSwift },
  { id: 'mac_overlay', label: 'DeskMiiOverlayView.swift', content: macOverlayViewSwift },
  { id: 'mac_engine', label: 'DeskMiiEngine.swift', content: macEngineSwift },
  { id: 'mac_renderer', label: 'DeskMiiRenderer.swift', content: macRendererSwift },
  { id: 'mac_studio', label: 'WiiMiiStudioView.swift', content: macStudioViewSwift },
  { id: 'mac_panels', label: 'DeskMiiPanels.swift', content: macPanelsSwift },
  { id: 'mac_models', label: 'DeskMiiModels.swift', content: macModelsSwift },
  { id: 'mac_store', label: 'DeskMiiStore.swift', content: macStoreSwift },
  { id: 'mac_pkg', label: 'Package.swift', content: macPackageSwift },
  { id: 'mac_cmd', label: 'DeskMii-Starten.command', content: startCommand },
  { id: 'mac_readme', label: 'ANLEITUNG-MACBOOK.md', content: anleitungMacMd },
];

interface ZipFileInput {
  path: string;
  content: string;
  executable?: boolean;
}

function buildMacZipEntries(): ZipFileInput[] {
  return [
    { path: 'DeskMii-macOS-Swift/ANLEITUNG-MACBOOK.md', content: anleitungMacMd },
    { path: 'DeskMii-macOS-Swift/Package.swift', content: macPackageSwift },
    {
      path: 'DeskMii-macOS-Swift/DeskMii-Starten.command',
      content: startCommand,
      executable: true,
    },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiModels.swift', content: macModelsSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiStore.swift', content: macStoreSwift },
    { path: 'DeskMii-macOS-Swift/Sources/MacWindowTracker.swift', content: macWindowTrackerSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiRenderer.swift', content: macRendererSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiEngine.swift', content: macEngineSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiOverlayView.swift', content: macOverlayViewSwift },
    { path: 'DeskMii-macOS-Swift/Sources/WiiMiiStudioView.swift', content: macStudioViewSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiPanels.swift', content: macPanelsSwift },
    { path: 'DeskMii-macOS-Swift/Sources/DeskMiiMacApp.swift', content: macAppSwift },
  ];
}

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

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5621, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 0x031e, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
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

export function downloadMacOSSwiftZip(): void {
  const blob = createStoredZipBlob(buildMacZipEntries());
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'DeskMii-macOS-Swift.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
