require("dotenv").config();
const nodemailer = require("nodemailer");

async function testEmail() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    await transporter.verify();
    console.log("SMTP Authentication Successful!");

    await transporter.sendMail({
      from: `"Tandavv Support" <${process.env.SMTP_FROM}>`,
      to: process.env.SUPPORT_EMAIL,
      subject: "TANDAVV SMTP Test",
      text: "Your TANDAVV email configuration is working successfully!",
    });

    console.log("Test email sent successfully!");
  } catch (error) {
    console.error("SMTP Test Failed:", error.message);
  }
}

testEmail();