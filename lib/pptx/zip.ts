"use client";

/**
 * Tiny stored (no-compression) ZIP writer. Sufficient for packaging our
 * standalone HTML deck into a single-file download. No native deflate, no
 * external deps; file sizes are only marginally larger than uncompressed.
 */

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

export function zipFiles(
  entries: { name: string; content: string | Uint8Array }[]
): Blob {
  const encoder = new TextEncoder();
  const items: ZipEntry[] = entries.map((e) => ({
    name: e.name,
    data:
      typeof e.content === "string" ? encoder.encode(e.content) : e.content,
  }));

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  const now = dosDateTime(new Date());

  for (const entry of items) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    // Local file header
    const local = new Uint8Array(30 + nameBytes.length);
    const dvLocal = new DataView(local.buffer);
    dvLocal.setUint32(0, 0x04034b50, true); // sig
    dvLocal.setUint16(4, 20, true); // version
    dvLocal.setUint16(6, 0, true); // flags
    dvLocal.setUint16(8, 0, true); // method = stored
    dvLocal.setUint16(10, now.time, true);
    dvLocal.setUint16(12, now.date, true);
    dvLocal.setUint32(14, crc, true);
    dvLocal.setUint32(18, size, true);
    dvLocal.setUint32(22, size, true);
    dvLocal.setUint16(26, nameBytes.length, true);
    dvLocal.setUint16(28, 0, true); // extra
    local.set(nameBytes, 30);
    localParts.push(local);
    localParts.push(entry.data);

    // Central directory entry
    const central = new Uint8Array(46 + nameBytes.length);
    const dvCentral = new DataView(central.buffer);
    dvCentral.setUint32(0, 0x02014b50, true);
    dvCentral.setUint16(4, 20, true); // version made by
    dvCentral.setUint16(6, 20, true); // version needed
    dvCentral.setUint16(8, 0, true);
    dvCentral.setUint16(10, 0, true);
    dvCentral.setUint16(12, now.time, true);
    dvCentral.setUint16(14, now.date, true);
    dvCentral.setUint32(16, crc, true);
    dvCentral.setUint32(20, size, true);
    dvCentral.setUint32(24, size, true);
    dvCentral.setUint16(28, nameBytes.length, true);
    dvCentral.setUint16(30, 0, true);
    dvCentral.setUint16(32, 0, true);
    dvCentral.setUint16(34, 0, true);
    dvCentral.setUint16(36, 0, true);
    dvCentral.setUint32(38, 0, true);
    dvCentral.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length + entry.data.length;
  }

  const centralStart = offset;
  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);

  // End of central directory record
  const eocd = new Uint8Array(22);
  const dv = new DataView(eocd.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(4, 0, true);
  dv.setUint16(6, 0, true);
  dv.setUint16(8, items.length, true);
  dv.setUint16(10, items.length, true);
  dv.setUint32(12, centralSize, true);
  dv.setUint32(16, centralStart, true);
  dv.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map(
    (u) => u.slice().buffer
  );
  return new Blob(blobParts, { type: "application/zip" });
}

function dosDateTime(d: Date) {
  const time =
    ((d.getHours() & 0x1f) << 11) |
    ((d.getMinutes() & 0x3f) << 5) |
    ((d.getSeconds() / 2) & 0x1f);
  const date =
    (((d.getFullYear() - 1980) & 0x7f) << 9) |
    (((d.getMonth() + 1) & 0x0f) << 5) |
    (d.getDate() & 0x1f);
  return { time, date };
}
