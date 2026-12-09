import assert from "node:assert/strict";
import test from "node:test";

import {
  describeAllowedTypes,
  formatFileSize,
  getRejectionReason,
  getUploadPercent,
  getUploadStatus,
  summarizeUploads,
  toAcceptAttribute,
} from "../upload-queue.ts";

test("a file's status follows error, completion, pause, then start", () => {
  assert.equal(getUploadStatus({ id: "a" }), "waiting");
  assert.equal(getUploadStatus({ id: "a", progress: { uploadStarted: 1 } }), "uploading");
  assert.equal(getUploadStatus({ id: "a", isPaused: true, progress: { uploadStarted: 1 } }), "paused");
  assert.equal(getUploadStatus({ id: "a", progress: { uploadStarted: 1, uploadComplete: true } }), "done");
  assert.equal(
    getUploadStatus({ id: "a", error: "boom", isPaused: true, progress: { uploadStarted: 1 } }),
    "failed",
  );
});

test("percent is a whole number between 0 and 100", () => {
  assert.equal(getUploadPercent({ id: "a" }), 0);
  assert.equal(getUploadPercent({ id: "a", progress: { percentage: 31.6 } }), 32);
  assert.equal(getUploadPercent({ id: "a", progress: { percentage: 140 } }), 100);
  assert.equal(getUploadPercent({ id: "a", progress: { percentage: -5 } }), 0);
  assert.equal(getUploadPercent({ id: "a", progress: { bytesUploaded: 25, bytesTotal: 100 } }), 25);
  assert.equal(getUploadPercent({ id: "a", progress: { bytesUploaded: false, bytesTotal: 100 } }), 0);
  assert.equal(getUploadPercent({ id: "a", progress: { bytesUploaded: 5, bytesTotal: 0 } }), 0);
  assert.equal(getUploadPercent({ id: "a", progress: { uploadComplete: true, percentage: 40 } }), 100);
});

test("a batch is settled only when every file finished or failed", () => {
  assert.deepEqual(summarizeUploads([]), { total: 0, done: 0, failed: 0, active: 0, settled: false });
  const done = { id: "1", progress: { uploadComplete: true } };
  const failed = { id: "2", error: "x" };
  const running = { id: "3", progress: { uploadStarted: 1 } };
  assert.deepEqual(summarizeUploads([done, failed, running]), {
    total: 3, done: 1, failed: 1, active: 1, settled: false,
  });
  assert.deepEqual(summarizeUploads([done, failed]), {
    total: 2, done: 1, failed: 1, active: 0, settled: true,
  });
});

test("file sizes read in the nearest unit", () => {
  assert.equal(formatFileSize(278), "278 B");
  assert.equal(formatFileSize(1024), "1 KB");
  assert.equal(formatFileSize(2.4 * 1024 * 1024), "2.4 MB");
  assert.equal(formatFileSize(1024 ** 3), "1 GB");
  assert.equal(formatFileSize(150 * 1024 * 1024 + 300000), "150 MB");
  assert.equal(formatFileSize(null), "");
  assert.equal(formatFileSize(-1), "");
  assert.equal(formatFileSize(Number.NaN), "");
});

test("allowed types become short labels without repeats", () => {
  assert.deepEqual(
    describeAllowedTypes(["image/png", "image/jpeg", "image/jpg", ".mp4", "video/mp4", "application/pdf"]),
    ["PNG", "JPG", "MP4", "PDF"],
  );
  assert.deepEqual(describeAllowedTypes(["image/*", " ", "audio/ogg"]), ["image", "OGG"]);
  assert.equal(toAcceptAttribute(["image/png", " .mp4 ", ""]), "image/png,.mp4");
});

test("a refused file is too large when over the limit, otherwise the wrong type", () => {
  assert.equal(getRejectionReason({ size: 11 }, 10), "too_large");
  assert.equal(getRejectionReason({ size: 10 }, 10), "type");
  assert.equal(getRejectionReason({ size: null }, 10), "type");
  assert.equal(getRejectionReason(undefined, 10), "other");
});
