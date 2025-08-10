const nodemailer = require('nodemailer');
require('dotenv').config();

// Quick test of your email configuration
async function quickEmailTest() {
  console.log('⚡ Quick Email Test...\n');

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: "invexis.test@gmail.com",
      pass: "cuthkgxcoxfctuwe"
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  try {
    console.log('🔌 Testing connection...');
    await transporter.verify();
    console.log('✅ Email connection successful!');

    console.log('\n📤 Sending test email...');
    const info = await transporter.sendMail({
      from: '"INVEXIS" <invexis.test@gmail.com>',
      to: 'invexis.test@gmail.com', // Send to same email
      subject: '🧪 Quick Test - INVEXIS',
      html: `
        <h2>🛒 INVEXIS Email Test</h2>
        <p>This email confirms that your email system is working!</p>
        <p>Sent at: ${new Date().toISOString()}</p>
        <p>✅ Ready for signup verification emails!</p>
      `
    });

    console.log('✅ Test email sent successfully!');
    console.log(`   Message ID: ${info.messageId}`);

    console.log('\n🎉 Email system is ready!');
    console.log('✅ When you signup on frontend, you WILL receive verification emails!');

  } catch (error) {
    console.error('❌ Email test failed:', error.message);
    console.log('\n🔧 This means signup emails will NOT work until this is fixed!');
  }
}

quickEmailTest();