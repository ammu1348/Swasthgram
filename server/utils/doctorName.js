// Format a doctor's display name with a single "Dr." prefix.
// Doctor names are sometimes saved with the prefix already included
// (for example "Dr. Test Kumar"), which used to produce "Dr. Dr. ..."
// in notifications. This helper adds the prefix only when missing.
function formatDoctorName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) {
    return "Doctor";
  }
  if (/^dr\.?\s+/i.test(trimmed) || /^dr\.?$/i.test(trimmed)) {
    // Normalise "Dr Test Kumar" / "DR. Test Kumar" to "Dr. Test Kumar".
    return trimmed.replace(/^dr\.?\s*/i, "Dr. ").trim();
  }
  return `Dr. ${trimmed}`;
}

module.exports = { formatDoctorName };
