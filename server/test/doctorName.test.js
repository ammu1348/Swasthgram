const test = require("node:test");
const assert = require("node:assert/strict");
const { formatDoctorName } = require("../utils/doctorName");

test("formatDoctorName adds the Dr. prefix only once", () => {
  assert.equal(formatDoctorName("Test Kumar"), "Dr. Test Kumar");
  assert.equal(formatDoctorName("Dr. Test Kumar"), "Dr. Test Kumar");
  assert.equal(formatDoctorName("Dr Test Kumar"), "Dr. Test Kumar");
  assert.equal(formatDoctorName("DR. Test Kumar"), "Dr. Test Kumar");
  assert.equal(formatDoctorName("  Dr.  Test Kumar  "), "Dr. Test Kumar");
  assert.equal(formatDoctorName(""), "Doctor");
  assert.equal(formatDoctorName(null), "Doctor");
  assert.equal(formatDoctorName(undefined), "Doctor");
});
