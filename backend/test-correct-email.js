const nodemailer = require('nodemailer');
require('dotenv').config();

// Test with your correct email credentials
async function testCorrectEmail() {
  console.log('🧪 Testing Email with Correct Credentials...\n');

  const emailConfig = {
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
  };

  console.log('📧 Email Configuration:');
  console.log(`   User: ${emailConfig.auth.user}`);
  console.log(`   Password: ${emailConfig.auth.pass}`);
  console.log(`   Verification URL: ${process.env.VERIFICATION_PAGE_URL}`);
  console.log('');

  try {
    // Test connection
    console.log('🔌 Testing SMTP connection...');
    const transporter = nodemailer.createTransport(emailConfig);
    await transporter.verify();
    console.log('✅ SMTP connection successful!');

    // Send test verification email
    console.log('\n📤 Sending test verification email...');
    
    const testToken = 'test-token-123';
    const verifyUrl = `${process.env.VERIFICATION_PAGE_URL}?token=${testToken}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="utf-8">
          <title>Email Verification - INVEXIS</title>
      </head>
      <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 30px; border-radius: 8px;">
              <h2 style="color: #007bff; text-align: center;">🛒 Welcome to INVEXIS!</h2>
              <p>Hello <strong>Test User</strong>,</p>
              <p>This is a test verification email to confirm the email system is working!</p>
              
              <div style="text-align: center; margin: 30px 0;">
                  <a href="${verifyUrl}" 
                     style="background-color: #007bff; 
                            color: white; 
                            padding: 15px 30px; 
                            text-decoration: none; 
                            border-radius: 5px; 
                            display: inline-block;
                            font-weight: bold;">
                      ✅ Verify My Email Address
                  </a>
              </div>
              
              <p>Verification URL: ${verifyUrl}</p>
              <p>Test sent at: ${new Date().toISOString()}</p>
          </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"INVEXIS" <${emailConfig.auth.user}>`,
      to: 'invexis.test@gmail.com', // Send to same email for testing
      subject: '🔐 Test Verification Email - INVEXIS',
      html,
      text: `Test verification email sent at ${new Date().toISOString()}`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully!');
    console.log(`   Message ID: ${info.messageId}`);
    console.log(`   To: ${mailOptions.to}`);

    console.log('\n🎉 Email system is working correctly!');
    console.log('\n📋 Next steps:');
    console.log('1. Check invexis.test@gmail.com inbox for the test email');
    console.log('2. Try signing up with any email address');
    console.log('3. The verification email should now be sent successfully');

  } catch (error) {
    console.error('❌ Email test failed:', error.message);
    
    if (error.message.includes('authentication')) {
      console.log('\n🔧 Authentication Error Solutions:');
      console.log('1. Check if 2-Factor Authentication is enabled on invexis.test@gmail.com');
      console.log('2. Verify the App Password is correct: cuthkgxcoxfctuwe');
      console.log('3. Generate a new App Password if needed');
    }
    
    if (error.message.includes('connection')) {
      console.log('\n🔧 Connection Error Solutions:');
      console.log('1. Check internet connection');
      console.log('2. Try again in a few minutes');
      console.log('3. Check if Gmail SMTP is accessible');
    }
  }
}

testCorrectEmail();