const nodemailer = require('nodemailer');
require('dotenv').config();

// Test email configuration and sending
async function debugEmailIssue() {
  console.log('🔍 Debugging Email Configuration...\n');

  // Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`   VERIFICATION_PAGE_URL: ${process.env.VERIFICATION_PAGE_URL || 'NOT SET'}`);
  console.log(`   JWT_SECRET: ${process.env.JWT_SECRET ? 'SET' : 'NOT SET'}`);
  console.log('');

  // Email configuration
  const emailConfig = {
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: "chowdaryvineelan@gmail.com",
      pass: "hofqiafgrndodcsr"
    },
    tls: {
      rejectUnauthorized: false
    }
  };

  console.log('📧 Email Configuration:');
  console.log(`   Host: ${emailConfig.host}`);
  console.log(`   Port: ${emailConfig.port}`);
  console.log(`   User: ${emailConfig.auth.user}`);
  console.log(`   Password: ${emailConfig.auth.pass ? 'SET' : 'NOT SET'}`);
  console.log('');

  try {
    // Create transporter
    console.log('🔌 Creating email transporter...');
    const transporter = nodemailer.createTransport(emailConfig);

    // Test connection
    console.log('🔍 Testing SMTP connection...');
    await transporter.verify();
    console.log('✅ SMTP connection successful!');

    // Send test email
    console.log('\n📤 Sending test email...');
    const testEmail = 'test@example.com'; // Change this to your actual email for testing

    const mailOptions = {
      from: `"INVEXIS Test" <${emailConfig.auth.user}>`,
      to: testEmail,
      subject: '🧪 Test Email - INVEXIS Verification System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 30px; border-radius: 8px;">
            <h2 style="color: #007bff; text-align: center;">🛒 INVEXIS Email Test</h2>
            <p>This is a test email to verify that the INVEXIS email system is working correctly.</p>
            <p><strong>Test Details:</strong></p>
            <ul>
              <li>Sent at: ${new Date().toISOString()}</li>
              <li>From: ${emailConfig.auth.user}</li>
              <li>SMTP Host: ${emailConfig.host}</li>
              <li>Port: ${emailConfig.port}</li>
            </ul>
            <p>If you received this email, the email configuration is working properly!</p>
          </div>
        </div>
      `,
      text: `INVEXIS Email Test - Sent at ${new Date().toISOString()}`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully!');
    console.log(`   Message ID: ${info.messageId}`);
    console.log(`   To: ${testEmail}`);
    console.log(`   Response: ${info.response}`);

    console.log('\n🎉 Email system is working correctly!');
    console.log('\n💡 If you still don\'t receive signup verification emails:');
    console.log('1. Check your spam/junk folder');
    console.log('2. Make sure the email address you\'re signing up with is correct');
    console.log('3. Check the backend console for error messages during signup');
    console.log('4. Verify that VERIFICATION_PAGE_URL is set in your .env file');

  } catch (error) {
    console.error('❌ Email test failed:', error.message);
    console.log('\n🔧 Troubleshooting steps:');
    
    if (error.message.includes('authentication')) {
      console.log('1. ❌ Gmail authentication failed');
      console.log('   - Check if the Gmail password is correct');
      console.log('   - Make sure 2-Factor Authentication is enabled on Gmail');
      console.log('   - Generate a new App Password from Gmail settings');
      console.log('   - Update the password in auth.js');
    }
    
    if (error.message.includes('connection')) {
      console.log('2. ❌ Connection failed');
      console.log('   - Check your internet connection');
      console.log('   - Verify SMTP settings (host, port)');
      console.log('   - Check if firewall is blocking the connection');
    }
    
    if (error.message.includes('timeout')) {
      console.log('3. ❌ Connection timeout');
      console.log('   - Try again in a few minutes');
      console.log('   - Check if Gmail SMTP is temporarily unavailable');
    }

    console.log('\n📧 Gmail App Password Setup:');
    console.log('1. Go to Gmail Settings → Security');
    console.log('2. Enable 2-Factor Authentication');
    console.log('3. Generate App Password for "Mail"');
    console.log('4. Use that password in the email configuration');
  }
}

debugEmailIssue();