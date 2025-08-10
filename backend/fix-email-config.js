// Quick script to test and fix email configuration
const nodemailer = require('nodemailer');
require('dotenv').config();

async function fixEmailConfig() {
  console.log('🔧 Email Configuration Fix & Test\n');

  // Updated email configuration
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

  try {
    console.log('1️⃣ Testing email connection...');
    const transporter = nodemailer.createTransport(emailConfig);
    await transporter.verify();
    console.log('✅ Email connection successful!');

    console.log('\n2️⃣ Testing email sending...');
    const testEmail = 'chowdaryvineelan@gmail.com'; // Send to same email for testing

    const mailOptions = {
      from: `"INVEXIS" <${emailConfig.auth.user}>`,
      to: testEmail,
      subject: '🔐 Test Verification Email - INVEXIS',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f8f9fa; padding: 30px; border-radius: 8px;">
            <h2 style="color: #007bff; text-align: center;">🛒 Welcome to INVEXIS!</h2>
            <p>Hello <strong>Test User</strong>,</p>
            <p>This is a test verification email. If you receive this, the email system is working!</p>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="https://page-test.edgeone.app/?token=test123" 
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
            
            <p>Test sent at: ${new Date().toISOString()}</p>
          </div>
        </div>
      `,
      text: `INVEXIS Test Verification Email - Sent at ${new Date().toISOString()}`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully!');
    console.log(`   Message ID: ${info.messageId}`);

    console.log('\n🎉 Email system is working!');
    console.log('\n📋 Next steps:');
    console.log('1. Check your email inbox for the test email');
    console.log('2. Try signing up with a real email address');
    console.log('3. Check spam folder if you don\'t see the email');
    console.log('4. Make sure your hosted verification page URL is correct');

  } catch (error) {
    console.error('❌ Email configuration failed:', error.message);
    
    console.log('\n🔧 Possible solutions:');
    console.log('1. Check Gmail App Password is correct');
    console.log('2. Make sure 2FA is enabled on Gmail account');
    console.log('3. Generate new App Password if needed');
    console.log('4. Check internet connection');
    
    console.log('\n📧 Gmail App Password Setup:');
    console.log('• Go to myaccount.google.com');
    console.log('• Security → 2-Step Verification → App passwords');
    console.log('• Generate password for "Mail"');
    console.log('• Use that password in the configuration');
  }
}

fixEmailConfig();