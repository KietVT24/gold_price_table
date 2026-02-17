import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

interface SendEmailParams {
  to: string;
  name: string;
  shopName: string;
}

export async function sendRegistrationEmail({ to, name, shopName }: SendEmailParams) {
  // If SMTP credentials are missing, we log to console (dev mode fallback)
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('--- [MOCK EMAIL SEND] ---');
    console.log(`To: ${to}`);
    console.log(`Subject: Chào mừng đến với Gold System`);
    console.log(`Body: Xin chào ${name}, chúc mừng bạn đã tạo cửa hàng ${shopName} thành công.`);
    console.log('--- [END MOCK EMAIL] ---');
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Gold System" <no-reply@goldsystem.com>',
      to,
      subject: "Chào mừng đến với Gold System - Đăng ký thành công",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Xin chào ${name},</h2>
          <p>Chúc mừng bạn đã đăng ký thành công tài khoản tại Gold System.</p>
          <p>Thông tin cửa hàng của bạn:</p>
          <ul>
            <li><strong>Tên cửa hàng:</strong> ${shopName}</li>
            <li><strong>Email đăng nhập:</strong> ${to}</li>
          </ul>
          <p>Bạn có thể đăng nhập ngay bây giờ để bắt đầu quản lý cửa hàng của mình.</p>
          <br/>
          <p>Trân trọng,</p>
          <p>Đội ngũ Gold System</p>
        </div>
      `,
    });

    console.log("Message sent: %s", info.messageId);
  } catch (error) {
    console.error("Error sending email:", error);
    // Don't throw error to avoid failing the registration request, 
    // just log it. The user account is already created.
  }
}

interface SendVerificationCodeParams {
  to: string;
  code: string;
  type: 'registration' | 'password_reset';
}

export async function sendVerificationCode({ to, code, type }: SendVerificationCodeParams) {
  const subject = type === 'registration' 
    ? 'Mã xác thực đăng ký tài khoản' 
    : 'Mã xác thực đặt lại mật khẩu';
  
  const message = type === 'registration'
    ? 'Cảm ơn bạn đã đăng ký tài khoản tại Gold System.'
    : 'Bạn đã yêu cầu đặt lại mật khẩu tài khoản.';

  // If SMTP credentials are missing, log to console (dev mode fallback)
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('--- [MOCK VERIFICATION EMAIL] ---');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Code: ${code}`);
    console.log('--- [END MOCK EMAIL] ---');
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Gold System" <no-reply@goldsystem.com>',
      to,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-bottom: 20px;">${subject}</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.5;">${message}</p>
            <p style="color: #666; font-size: 16px; line-height: 1.5;">Mã xác thực của bạn là:</p>
            <div style="background-color: #f0f0f0; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563eb;">${code}</span>
            </div>
            <p style="color: #999; font-size: 14px;">Mã này sẽ hết hạn sau 10 phút.</p>
            <p style="color: #999; font-size: 14px;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">Trân trọng,<br/>Đội ngũ Gold System</p>
          </div>
        </div>
      `,
    });

    console.log("Verification code sent: %s", info.messageId);
  } catch (error) {
    console.error("Error sending verification email:", error);
    throw error; // Throw error for verification emails as they are critical
  }
}

