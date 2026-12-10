const AbdmRecordShare = require("../models/AbdmRecordShare");
const Appointment = require("../models/Appointment");
const HealthRecord = require("../models/HealthRecord");

async function doctorHasConfirmedAppointment(patientId, doctor) {
  return Boolean(
    await Appointment.exists({
      patient: patientId,
      doctor: doctor._id,
      status: "Confirmed",
    })
  );
}

async function doctorHasAbdmConsent(record, doctor) {
  if (
    !doctor.abdm?.hiuId ||
    record.abdm?.source !== "abdm" ||
    record.abdm.consentStatus !== "GRANTED" ||
    !record.abdm.consentExpiresAt ||
    record.abdm.consentExpiresAt <= new Date() ||
    !record.abdm.shareTransactionId ||
    !record.abdm.careContextReference
  ) {
    return false;
  }

  return Boolean(
    await AbdmRecordShare.exists({
      owner: record.patient,
      transactionId: record.abdm.shareTransactionId,
      hiuId: doctor.abdm.hiuId,
      status: { $in: ["TRANSFERRED", "RECEIVED"] },
      "consent.accessMode": "VIEW",
      "consent.dataEraseAt": { $gt: new Date() },
      "consent.careContexts.careContextReference":
        record.abdm.careContextReference,
    })
  );
}

async function doctorCanAccessRecord(record, doctor) {
  if (await doctorHasConfirmedAppointment(record.patient, doctor)) return true;
  return doctorHasAbdmConsent(record, doctor);
}

async function findAbdmAuthorizedHealthRecord(patientId, doctor) {
  if (!doctor.abdm?.hiuId) return null;
  const records = await HealthRecord.find({
    patient: patientId,
    "abdm.source": "abdm",
    "abdm.consentStatus": "GRANTED",
    "abdm.consentExpiresAt": { $gt: new Date() },
    "abdm.shareTransactionId": { $exists: true, $ne: "" },
    "abdm.careContextReference": { $exists: true, $ne: "" },
  }).select("patient abdm");

  for (const record of records) {
    if (await doctorHasAbdmConsent(record, doctor)) return record;
  }
  return null;
}

async function doctorCanAccessPrescription(medicine, doctor) {
  const patientId = medicine.patient?._id || medicine.patient;
  const prescribedBy = medicine.prescribedBy?._id || medicine.prescribedBy;
  if (
    !prescribedBy ||
    prescribedBy.toString() !== doctor._id.toString()
  ) {
    return false;
  }

  if (
    medicine.authorizationMethod === "appointment" &&
    medicine.appointment
  ) {
    return Boolean(
      await Appointment.exists({
        _id: medicine.appointment,
        patient: patientId,
        doctor: doctor._id,
        status: "Confirmed",
      })
    );
  }

  if (
    medicine.authorizationMethod === "abdm" &&
    medicine.abdmAuthorizationRecord
  ) {
    const record = await HealthRecord.findOne({
      _id: medicine.abdmAuthorizationRecord,
      patient: patientId,
    }).select("patient abdm");
    return Boolean(record && (await doctorHasAbdmConsent(record, doctor)));
  }
  return false;
}

module.exports = {
  doctorCanAccessPrescription,
  doctorCanAccessRecord,
  doctorHasAbdmConsent,
  doctorHasConfirmedAppointment,
  findAbdmAuthorizedHealthRecord,
};
