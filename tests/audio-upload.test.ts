import assert from "node:assert/strict";
import test from "node:test";
import { audioUploadProblem, MAX_AUDIO_UPLOAD_BYTES } from "@/lib/audio-path";

test("les formats compressés lus sur mobile sont acceptés", () => {
  for (const name of ["teil-1.mp3", "TEIL.MP3", "a.m4a", "a.aac"]) {
    assert.equal(audioUploadProblem(name, 2_400_000), null, name);
  }
});

test("WAV et noms sans format compressé sont refusés", () => {
  for (const name of ["teil-1.wav", "a.flac", "a.mp3.wav", "audio"]) {
    assert.match(audioUploadProblem(name, 1000) ?? "", /MP3/, name);
  }
});

test("la taille est bornée quand elle est connue", () => {
  assert.equal(audioUploadProblem("a.mp3", MAX_AUDIO_UPLOAD_BYTES), null);
  assert.match(audioUploadProblem("a.mp3", MAX_AUDIO_UPLOAD_BYTES + 1) ?? "", /zu groß/);
  assert.equal(audioUploadProblem("a.mp3"), null);
});
