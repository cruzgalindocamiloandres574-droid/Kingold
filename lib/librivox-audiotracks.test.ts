import assert from "node:assert/strict";
import test from "node:test";
import {
  LIBRIVOX_AUDIO_TRACK_BATCH_SIZE,
  parseLibriVoxAudioTracks,
} from "./librivox-audiotracks.ts";

test("keeps direct Archive.org MP3 sections from the official LibriVox API", () => {
  const result = parseLibriVoxAudioTracks({
    sections: [
      {
        section_number: "1",
        title: "Capítulo primero",
        language: "Spanish",
        listen_url: "https://archive.org/download/example/01.mp3",
      },
      {
        section_number: 2,
        title: "Chapter two",
        language: "English",
        listen_url: "https://ia800100.us.archive.org/12/items/example/02.mp3",
      },
    ],
  });

  assert.deepEqual(result, {
    tracks: [
      {
        label: "01 · Capítulo primero",
        language: "es",
        url: "https://archive.org/download/example/01.mp3",
      },
      {
        label: "02 · Chapter two",
        language: "en",
        url: "https://ia800100.us.archive.org/12/items/example/02.mp3",
      },
    ],
    fetchedCount: 2,
    skippedInvalidCount: 0,
  });
  assert.ok(result.tracks.every((track) => !("verified" in track)));
});

test("rejects non-HTTPS, non-Archive.org, web-page and non-MP3 section links", () => {
  const result = parseLibriVoxAudioTracks({
    sections: [
      { section_number: 1, title: "HTTP", language: "Spanish", listen_url: "http://archive.org/download/a.mp3" },
      { section_number: 2, title: "Foreign host", language: "Spanish", listen_url: "https://media.example/a.mp3" },
      { section_number: 3, title: "Web page", language: "Spanish", listen_url: "https://archive.org/details/example" },
      { section_number: 4, title: "M4A", language: "Spanish", listen_url: "https://archive.org/download/a.m4a" },
      { section_number: 5, title: "Credential", language: "Spanish", listen_url: "https://user:pass@archive.org/download/a.mp3" },
      { section_number: 6, title: "Accepted", language: "Spanish", listen_url: "https://archive.org/download/a.mp3" },
    ],
  });

  assert.equal(result.tracks.length, 1);
  assert.equal(result.tracks[0].url, "https://archive.org/download/a.mp3");
  assert.equal(result.skippedInvalidCount, 5);
});

test("deduplicates identical section URLs and preserves section order", () => {
  const result = parseLibriVoxAudioTracks({
    sections: [
      { section_number: 4, title: "Fourth", listen_url: "https://archive.org/download/a/04.mp3" },
      { section_number: 5, title: "Duplicate", listen_url: "https://archive.org/download/a/04.mp3" },
      { section_number: 6, title: "Sixth", listen_url: "https://archive.org/download/a/06.mp3" },
    ],
  });

  assert.deepEqual(result.tracks.map((track) => track.label), ["04 · Fourth", "06 · Sixth"]);
  assert.equal(result.skippedInvalidCount, 1);
});

test("uses the source book language as fallback without marking Latin Spanish verified", () => {
  const result = parseLibriVoxAudioTracks({
    sections: [{
      section_number: 1,
      title: "Lectura",
      listen_url: "https://archive.org/download/example/01.mp3",
    }],
  }, "es");

  assert.equal(result.tracks[0].language, "es");
  assert.equal("verified" in result.tracks[0], false);
});

test("prefers the parent book language when the API defaults an untagged Spanish section to English", () => {
  const result = parseLibriVoxAudioTracks({
    sections: [{
      section_number: 1,
      title: "Capítulo en español",
      language: "English",
      listen_url: "https://archive.org/download/example/01.mp3",
    }],
  }, "es", true);

  assert.equal(result.tracks[0].language, "es");
  assert.equal("verified" in result.tracks[0], false);
});

test("keeps audiobook chapter lists within the player limit", () => {
  const result = parseLibriVoxAudioTracks({
    sections: Array.from({ length: 125 }, (_, index) => ({
      section_number: index + 1,
      title: "Chapter " + (index + 1),
      language: "Spanish",
      listen_url: "https://archive.org/download/example/" + String(index + 1).padStart(3, "0") + ".mp3",
    })),
  });
  assert.equal(result.tracks.length, 120);
  assert.equal(result.skippedInvalidCount, 5);
});

test("rejects malformed response envelopes and exposes the small import batch", () => {
  assert.throws(() => parseLibriVoxAudioTracks(null), /sections/);
  assert.throws(() => parseLibriVoxAudioTracks({ sections: "not-an-array" }), /sections/);
  assert.equal(LIBRIVOX_AUDIO_TRACK_BATCH_SIZE, 5);
});
