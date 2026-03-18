const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

function getAdminRecipients() {
  const raw = process.env.CONTRACT_ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

function getMailFrom() {
  return process.env.MAIL_FROM || "onboarding@resend.dev";
}

function buildPrintableUrl(contractId, req) {
  const baseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get("host")}`;
  return `${baseUrl}/api/contracts/${contractId}/printable`;
}

async function sendSignedContractNotification({ contract, user, property, req }) {
  const recipients = getAdminRecipients();
  if (!recipients.length) {
    console.warn("[mailer] CONTRACT_ADMIN_EMAILS is empty, skipping admin email");
    return;
  }

  const printableUrl = buildPrintableUrl(contract._id, req);

  await resend.emails.send({
    from: getMailFrom(),
    to: recipients,
    subject: `נחתם חוזה חדש | ${property?.title || "נכס"} | ${contract._id}`,
    html: `
      <div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;text-align:right">
        <h2>נחתם חוזה חדש במערכת</h2>
        <p><strong>מזהה חוזה:</strong> ${contract._id}</p>
        <p><strong>שם חותם:</strong> ${contract.signerName || user?.name || ""}</p>
        <p><strong>אימייל משתמש:</strong> ${user?.email || ""}</p>
        <p><strong>נכס:</strong> ${property?.title || ""}</p>
        <p><strong>עיר:</strong> ${property?.city || ""}</p>
        <p><strong>סכום השקעה:</strong> ₪ ${Number(contract.amount || 0).toLocaleString("he-IL")}</p>
        <p><strong>תאריך חתימה:</strong> ${new Date(contract.signedDate).toLocaleString("he-IL")}</p>
        <p><a href="${printableUrl}" target="_blank">פתיחת החוזה המלא</a></p>
      </div>
    `,
  });
}

async function sendResetPasswordEmail({ to, resetUrl }) {
  await resend.emails.send({
    from: getMailFrom(),
    to,
    subject: "איפוס סיסמה - Stake",
    html: `
      <div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;text-align:right">
        <h2>איפוס סיסמה</h2>
        <p>לחץ על הקישור הבא כדי לאפס את הסיסמה:</p>
        <p><a href="${resetUrl}" target="_blank">${resetUrl}</a></p>
      </div>
    `,
  });
}

module.exports = {
  sendSignedContractNotification,
  sendResetPasswordEmail,
};

