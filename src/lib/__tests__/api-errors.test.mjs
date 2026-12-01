import test from "node:test";
import assert from "node:assert/strict";
import {
  describeActionError,
  getErrorStatus,
  getServerErrorMessage,
  isPermissionDenied,
} from "../api-errors.ts";

const axiosError = (status, data) => ({ message: "Request failed", response: { status, data } });

test("reads the status from axios, tus and Uppy upload errors", () => {
  assert.equal(getErrorStatus(axiosError(403)), 403);
  assert.equal(getErrorStatus({ originalResponse: { getStatus: () => 403 } }), 403);
  // Uppy wraps tus failures and keeps the tus message only as text.
  assert.equal(
    getErrorStatus({
      message: "Failed to upload photo.png",
      details:
        "tus: unexpected response while creating upload, originated from request (method: POST, url: https://x/files, response code: 403, response text: Forbidden, request id: n/a)",
    }),
    403,
  );
  assert.equal(getErrorStatus({ status: 422 }), 422);
  assert.equal(getErrorStatus(new Error("Network Error")), undefined);
  assert.equal(getErrorStatus(null), undefined);
  assert.equal(getErrorStatus("403"), undefined);
});

test("recognises permission refusals only", () => {
  assert.equal(isPermissionDenied(axiosError(403)), true);
  assert.equal(isPermissionDenied(axiosError(401)), false);
  assert.equal(isPermissionDenied(axiosError(500)), false);
  assert.equal(isPermissionDenied(new Error("Failed to upload")), false);
});

test("uses the server's validation message for refused requests", () => {
  assert.equal(
    getServerErrorMessage(
      axiosError(422, {
        message: "The given data was invalid.",
        errors: { "emails.0": ["This user is already a member of this space."] },
      }),
    ),
    "This user is already a member of this space.",
  );
  assert.equal(getServerErrorMessage(axiosError(409, { message: "Already invited." })), "Already invited.");
  assert.equal(getServerErrorMessage(axiosError(422, { errors: { email: "Invalid email." } })), "Invalid email.");
});

test("never shows server error text for other failures", () => {
  assert.equal(getServerErrorMessage(axiosError(500, { message: "SQLSTATE[23000]" })), undefined);
  assert.equal(getServerErrorMessage(axiosError(403, { message: "Forbidden" })), undefined);
  assert.equal(getServerErrorMessage(axiosError(422, {})), undefined);
  assert.equal(getServerErrorMessage(new Error("Network Error")), undefined);
});

test("picks the permission message for 403 and the fallback otherwise", () => {
  assert.equal(describeActionError(axiosError(403), "Failed.", "No permission."), "No permission.");
  assert.equal(describeActionError(axiosError(500), "Failed.", "No permission."), "Failed.");
});
