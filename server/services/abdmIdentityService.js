const crypto = require("crypto");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const HealthRecord = require("../models/HealthRecord");
const AbdmProfessional = require("../models/AbdmProfessional");

function hashIdentifier(value) {
  if (!value) return undefined;
  return crypto.createHash("sha256").update(String(value).trim().toLowerCase()).digest("hex");
}

async function linkUserAbdmIdentity({ userId, abhaAddress, abhaNumber, hprId, hfrId }) {
  if (!userId) throw new Error("userId is required.");
  const user = await User.findById(userId);
  if (!user) throw new Error("Local user not found.");

  user.abdm = user.abdm || {};
  if (abhaAddress) {
    user.abdm.abhaAddress = abhaAddress;
    user.abdm.abhaAddressHash = hashIdentifier(abhaAddress);
  }
  if (abhaNumber) user.abdm.abhaNumberHash = hashIdentifier(abhaNumber);
  if (hprId) user.abdm.hprId = hprId;
  if (hfrId) user.abdm.hfrId = hfrId;
  user.abdm.verifiedAt = new Date();
  await user.save();
  return user;
}

async function linkDoctorAbdmIdentity({
  doctorId,
  hpId,
  hprId,
  hfrId,
  hiuId,
  registrationStatus,
}) {
  if (!doctorId) throw new Error("doctorId is required.");
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new Error("Doctor not found.");

  doctor.abdm = doctor.abdm || {};
  if (hpId) doctor.abdm.hpId = hpId;
  if (hprId) doctor.abdm.hprId = hprId;
  if (hfrId) doctor.abdm.hfrId = hfrId;
  if (hiuId) doctor.abdm.hiuId = hiuId;
  doctor.abdm.registrationStatus = registrationStatus || "LINKED";
  doctor.abdm.linkedAt = new Date();
  await doctor.save();
  return doctor;
}

async function attachAbdmShareToHealthRecord({
  recordId,
  careContextReference,
  shareTransactionId,
  consentStatus,
  consentExpiresAt,
}) {
  if (!recordId) throw new Error("recordId is required.");
  const record = await HealthRecord.findById(recordId);
  if (!record) throw new Error("Health record not found.");

  record.abdm = record.abdm || {};
  record.abdm.source = "abdm";
  record.abdm.careContextReference = careContextReference;
  record.abdm.shareTransactionId = shareTransactionId;
  record.abdm.consentStatus = consentStatus || "GRANTED";
  record.abdm.consentExpiresAt = consentExpiresAt ? new Date(consentExpiresAt) : undefined;
  record.abdm.receivedAt = new Date();
  await record.save();
  return record;
}

async function mapProfessionalToLocalUser({ professionalId, userId }) {
  if (!professionalId || !userId) throw new Error("professionalId and userId are required.");
  const professional = await AbdmProfessional.findById(professionalId);
  if (!professional) throw new Error("ABDM professional mapping not found.");
  professional.user = userId;
  await professional.save();
  return professional;
}

module.exports = {
  hashIdentifier,
  linkUserAbdmIdentity,
  linkDoctorAbdmIdentity,
  attachAbdmShareToHealthRecord,
  mapProfessionalToLocalUser,
};
