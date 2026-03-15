const nodemailer = require("nodemailer");

function getAdminRecipients() {
  const raw = process.env.CONTRACT_ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !port || !user || !pass) {
    throw new Error("SMTP environment variables are missing");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

function buildAdminContractEmail({ contract, user, property, printableUrl }) {
  const signedAt = contract?.signedDate
    ? new Date(contract.signedDate).toLocaleString("he-IL")
    : "";

  const amount = Number(contract?.amount || 0).toLocaleString("he-IL");
  const propertyValue = Number(contract?.propertyValue || 0).toLocaleString("he-IL");
  const ownershipPercent = `${(Number(contract?.ownershipPercent || 0) * 100).toFixed(2)}%`;

  const subject = `חוזה חדש נחתם | ${property?.title || "נכס"} | ${contract?._id || ""}`;

  const html = `
    <div style="font-family:Arial,sans-serif;direction:rtl;text-align:right;line-height:1.8">
      <h2>נחתם חוזה חדש במערכת</h2>

      <p><strong>מזהה חוזה:</strong> ${contract?._id || ""}</p>
      <p><strong>שם חותם:</strong> ${contract?.signerName || user?.name || ""}</p>
      <p><strong>אימייל משתמש:</strong> ${user?.email || ""}</p>
      <p><strong>נכס:</strong> ${property?.title || ""}</p>
      <p><strong>עיר:</strong> ${property?.city || ""}</p>
      <p><strong>שווי נכס:</strong> ₪ ${propertyValue}</p>
      <p><strong>סכום השקעה:</strong> ₪ ${amount}</p>
      <p><strong>אחוז בעלות:</strong> ${ownershipPercent}</p>
      <p><strong>תאריך חתימה:</strong> ${signedAt}</p>
      <p><strong>IP:</strong> ${contract?.signerIp || ""}</p>

      ${
        printableUrl
          ? `<p><a href="${printableUrl}" target="_blank" rel="noopener noreferrer">פתיחת החוזה המלא להדפסה</a></p>`
          : ""
      }

      <hr />
      <p>הודעה זו נשלחה אוטומטית ממערכת Stake.</p>
    </div>
  `;

  const text = `
נחתם חוזה חדש במערכת

מזהה חוזה: ${contract?._id || ""}
שם חותם: ${contract?.signerName || user?.name || ""}
אימייל משתמש: ${user?.email || ""}
נכס: ${property?.title || ""}
עיר: ${property?.city || ""}
שווי נכס: ₪ ${propertyValue}
סכום השקעה: ₪ ${amount}
אחוז בעלות: ${ownershipPercent}
תאריך חתימה: ${signedAt}
IP: ${contract?.signerIp || ""}

${printableUrl ? `קישור לחוזה: ${printableUrl}` : ""}

הודעה זו נשלחה אוטומטית ממערכת Stake.
  `.trim();

  return { subject, html, text };
}

async function sendSignedContractNotification({ contract, user, property, printableUrl }) {
  const recipients = getAdminRecipients();
  if (!recipients.length) {
    console.warn("[mailer] CONTRACT_ADMIN_EMAILS is empty, skipping email");
    return;
  }

  const transporter = createTransporter();
  const { subject, html, text } = buildAdminContractEmail({
    contract,
    user,
    property,
    printableUrl,
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: recipients.join(", "),
    subject,
    text,
    html,
  });
}

module.exports = {
  sendSignedContractNotification,
};
const nodemailer = require("nodemailer");

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || "false") === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error("Missing SMTP env vars (SMTP_HOST/SMTP_USER/SMTP_PASS)");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

async function sendMail({ to, subject, html, text }) {
  const transporter = getTransport();
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  return transporter.sendMail({ from, to, subject, html, text });
}

module.exports = { sendMail };

