const nodemailer = require("nodemailer");
require("dotenv").config();

// Bypass certificate errors (for development/antivirus issues)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER.trim(),
    pass: process.env.EMAIL_PASS.trim(), // App Password
  },
  tls: {
    rejectUnauthorized: false
  }
});

const sendOrderConfirmation = async (order, customerEmail) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("Email credentials missing. Skipping email.");
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: customerEmail,
    subject: `Order Confirmation - Order #${order._id}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h1 style="color: #1a1a1a;">Thank you for your order!</h1>
        <p>Hi ${order.customerName},</p>
        <p>We have received your order and it is being processed.</p>
        
        <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h3>Order Details</h3>
          <p><strong>Order ID:</strong> ${order._id}</p>
          <p><strong>Total Amount:</strong> Rs. ${order.totalPrice}</p>
          <p><strong>Payment Method:</strong> ${order.payment}</p>
          <p><strong>Address:</strong> ${order.address}</p>
        </div>

        <h3>Items Ordered:</h3>
        <ul>
          ${order.items.map(item => `
            <li>
              <strong>${item.name}</strong> (${item.size}) x ${item.quantity}
            </li>
          `).join('')}
        </ul>

        <p>We will notify you once your order is shipped.</p>
        <p>Best regards,<br/><strong>Custom Studio Team</strong></p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Order confirmation sent to ${customerEmail}`);
  } catch (error) {
    console.error("Error sending email:", error);
  }
};

const sendOtpEmail = async (email, otp) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("Email credentials missing. Skipping email.");
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: `Your Verification Code - ${otp}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
        <h2>Verify your Account</h2>
        <p>Your verification code is:</p>
        <h1 style="color: #4CAF50; letter-spacing: 5px;">${otp}</h1>
        <p>This code will expire in 10 minutes.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP sent to ${email}`);
  } catch (error) {
    console.error("Error sending OTP:", error);
  }
};

module.exports = { sendOrderConfirmation, sendOtpEmail };
