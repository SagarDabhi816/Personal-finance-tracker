const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, text, html }) => {
  let transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_PORT) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else if (
    process.env.EMAIL_USER &&
    process.env.CLIENT_ID &&
    process.env.CLIENT_SECRET &&
    process.env.EMAIL_REFRESH_TOKEN
  ) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.EMAIL_REFRESH_TOKEN,
      },
    });
  } else {
    throw new Error(
      "Email transport is not configured. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS or Gmail OAuth credentials.",
    );
  }

  await transporter.sendMail({
    from: `Finflow <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html, // ✅ now defined
  });
};

module.exports = sendEmail;
