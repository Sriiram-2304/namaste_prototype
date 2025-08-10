const { pool } = require('./config/database');

// Verify that signup data is stored in database immediately
async function verifyDatabaseStorage() {
  console.log('🗄️ Verifying Database Storage...\n');

  try {
    // Check recent users in database
    const recentUsers = await pool.query(`
      SELECT 
        user_id,
        name,
        email,
        is_active,
        created_at,
        updated_at
      FROM Users 
      ORDER BY created_at DESC 
      LIMIT 10
    `);

    console.log('📊 Recent Users in Database:');
    console.log('─'.repeat(80));
    console.log('ID | Name          | Email                    | Active | Created');
    console.log('─'.repeat(80));

    recentUsers.rows.forEach(user => {
      const createdAt = new Date(user.created_at).toLocaleString();
      console.log(
        `${user.user_id.toString().padEnd(2)} | ${user.name.padEnd(13)} | ${user.email.padEnd(24)} | ${user.is_active ? 'YES' : 'NO'} | ${createdAt}`
      );
    });

    console.log('─'.repeat(80));
    console.log(`Total users found: ${recentUsers.rows.length}`);

    // Count active vs inactive users
    const statusCount = await pool.query(`
      SELECT 
        is_active,
        COUNT(*) as count
      FROM Users 
      GROUP BY is_active
    `);

    console.log('\n📈 User Status Summary:');
    statusCount.rows.forEach(row => {
      const status = row.is_active ? 'Verified (Active)' : 'Pending Verification';
      console.log(`   ${status}: ${row.count} users`);
    });

    // Show users created in last 5 minutes (for testing)
    const recentSignups = await pool.query(`
      SELECT 
        user_id,
        name,
        email,
        is_active,
        created_at
      FROM Users 
      WHERE created_at > NOW() - INTERVAL '5 minutes'
      ORDER BY created_at DESC
    `);

    if (recentSignups.rows.length > 0) {
      console.log('\n🕐 Users Created in Last 5 Minutes:');
      recentSignups.rows.forEach(user => {
        const timeAgo = Math.round((Date.now() - new Date(user.created_at)) / 1000);
        console.log(`   ${user.name} (${user.email}) - ${timeAgo}s ago - ${user.is_active ? 'Verified' : 'Pending'}`);
      });
    } else {
      console.log('\n🕐 No users created in the last 5 minutes');
      console.log('   Try running the signup test to see real-time storage');
    }

    console.log('\n✅ Database verification complete!');
    console.log('\n💡 To test real-time storage:');
    console.log('1. Run: node test-signup-realtime.js');
    console.log('2. Then run this script again to see the new user');

  } catch (error) {
    console.error('❌ Database verification failed:', error.message);
  } finally {
    await pool.end();
  }
}

verifyDatabaseStorage();