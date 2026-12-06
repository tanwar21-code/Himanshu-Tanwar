import fs from "node:fs";
import path from "node:path";
import { TRACK_OVERRIDES, type PlaylistTrack } from "@/data/playlist";

const MUSIC_DIR = path.join(process.cwd(), "public", "music");
const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  ".mp3",
  ".wav",
  ".ogg",
  ".m4a",
  ".aac",
  ".flac",
  ".webm",
]);

function humanizeFilename(filename: string): string {
  const base = filename.replace(/\.[^/.]+$/, "");
  const spaced = base
    .replace(/[_-]+/g, " ")
    .replace(/([a-zA-Z])(\d+)/g, "$1 $2")
    .replace(/(\d+)([a-zA-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  if (!spaced) return filename;

  return spaced
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function decodeId3Text(buf: Buffer): string {
  if (buf.length === 0) return "";
  const encoding = buf[0];
  const payload = buf.subarray(1);

  let decoded = "";
  if (encoding === 0) {
    decoded = payload.toString("latin1");
  } else if (encoding === 1) {
    if (payload.length >= 2 && payload[0] === 0xfe && payload[1] === 0xff) {
      const swapped = Buffer.from(payload.subarray(2));
      swapped.swap16();
      decoded = swapped.toString("utf16le");
    } else if (
      payload.length >= 2 &&
      payload[0] === 0xff &&
      payload[1] === 0xfe
    ) {
      decoded = payload.subarray(2).toString("utf16le");
    } else {
      decoded = payload.toString("utf16le");
    }
  } else if (encoding === 2) {
    const swapped = Buffer.from(payload);
    swapped.swap16();
    decoded = swapped.toString("utf16le");
  } else {
    decoded = payload.toString("utf8");
  }

  return decoded.replace(/\0/g, "").replace(/^\uFEFF/, "").trim();
}

function readId3Metadata(filePath: string): { title?: string; artist?: string } {
  let fd: number | null = null;
  try {
    const stat = fs.statSync(filePath);
    fd = fs.openSync(filePath, "r");

    const headSize = Math.min(stat.size, 65536);
    const head = Buffer.alloc(headSize);
    fs.readSync(fd, head, 0, headSize, 0);

    let title: string | undefined;
    let artist: string | undefined;

    // Parse ID3v2.3 / ID3v2.4 header + TIT2 / TPE1 frames if present
    if (
      head.length >= 10 &&
      head.subarray(0, 3).toString("ascii") === "ID3"
    ) {
      const majorVersion = head[3];
      const tagSize =
        ((head[6] & 0x7f) << 21) |
        ((head[7] & 0x7f) << 14) |
        ((head[8] & 0x7f) << 7) |
        (head[9] & 0x7f);
      const limit = Math.min(head.length, 10 + tagSize);

      let offset = 10;
      if (majorVersion === 3 || majorVersion === 4) {
        while (offset + 10 <= limit) {
          const frameId = head.subarray(offset, offset + 4).toString("ascii");
          if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

          const frameSize =
            majorVersion === 4
              ? ((head[offset + 4] & 0x7f) << 21) |
                ((head[offset + 5] & 0x7f) << 14) |
                ((head[offset + 6] & 0x7f) << 7) |
                (head[offset + 7] & 0x7f)
              : head.readUInt32BE(offset + 4);

          if (frameSize <= 0 || offset + 10 + frameSize > limit) break;

          const data = head.subarray(offset + 10, offset + 10 + frameSize);
          if (frameId === "TIT2" && !title) {
            const val = decodeId3Text(data);
            if (val) title = val;
          } else if (frameId === "TPE1" && !artist) {
            const val = decodeId3Text(data);
            if (val) artist = val;
          }

          if (title && artist) break;
          offset += 10 + frameSize;
        }
      }
    }

    // Fallback to ID3v1 footer (last 128 bytes)
    if ((!title || !artist) && stat.size >= 128) {
      const tail = Buffer.alloc(128);
      fs.readSync(fd, tail, 0, 128, stat.size - 128);
      if (tail.subarray(0, 3).toString("ascii") === "TAG") {
        if (!title) {
          const v1Title = tail
            .subarray(3, 33)
            .toString("latin1")
            .replace(/\0/g, "")
            .trim();
          if (v1Title) title = v1Title;
        }
        if (!artist) {
          const v1Artist = tail
            .subarray(33, 63)
            .toString("latin1")
            .replace(/\0/g, "")
            .trim();
          if (v1Artist) artist = v1Artist;
        }
      }
    }

    return { title, artist };
  } catch {
    return {};
  } finally {
    if (fd !== null) {
      fs.closeSync(fd);
    }
  }
}

/**
 * Automatically discovers all supported audio files in `public/music/`,
 * extracting optional ID3 metadata or clean humanized filenames.
 */
export function discoverMusicTracks(): PlaylistTrack[] {
  if (!fs.existsSync(MUSIC_DIR)) {
    return [];
  }

  const entries = fs.readdirSync(MUSIC_DIR, { withFileTypes: true });

  const audioFiles = entries
    .filter((entry) => {
      if (!entry.isFile()) return false;
      const ext = path.extname(entry.name).toLowerCase();
      return SUPPORTED_AUDIO_EXTENSIONS.has(ext);
    })
    .map((entry) => entry.name)
    .sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );

  return audioFiles.map((filename) => {
    const fullPath = path.join(MUSIC_DIR, filename);
    const id3 = readId3Metadata(fullPath);
    const override = TRACK_OVERRIDES[filename];

    return {
      id: filename,
      title: override?.title || id3.title || humanizeFilename(filename),
      artist: override?.artist || id3.artist || "Obsidian Audio",
      src: `/music/${encodeURIComponent(filename)}`,
    };
  });
}
