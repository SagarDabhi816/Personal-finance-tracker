const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, text, html }) => {
  let transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_PORT) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER || process.env.SMTP_HOST,
        pass: process.env.SMTP_PASS,
      },
    });
  } else if (
    process.env.SMTP_HOST &&
    process.env.OAUTH_CLIENTID &&
    process.env.OAUTH_CLIENT_SECRET &&
    process.env.OAUTH_REFRESH_TOKEN
  ) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: process.env.SMTP_HOST,
        clientId: process.env.OAUTH_CLIENTID,
        clientSecret: process.env.OAUTH_CLIENT_SECRET,
        refreshToken: process.env.OAUTH_REFRESH_TOKEN,
      },
    });
  } else {
    throw new Error(
      "Email transport is not configured. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS or Gmail OAuth credentials.",
    );
  }

  await transporter.sendMail({
    from: `Finflow <${process.env.SMTP_HOST}>`,
    to,
    subject,
    text,
    html, // ✅ now defined
  });
};

module.exports = sendEmail;
