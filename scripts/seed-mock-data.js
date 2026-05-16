#!/usr/bin/env node

const http = require('http');

// Mock data
const firstNames = ['Alex', 'Jordan', 'Casey', 'Morgan', 'Taylor', 'Riley', 'Avery', 'Blake', 'Devon', 'Quinn', 'Sam', 'Parker', 'Reese', 'Skylar', 'Phoenix', 'Dakota', 'River', 'Bailey', 'Cameron', 'Jamie'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];

const locations = ['Ljubljana', 'Maribor', 'Celje', 'Kranj', 'Novo Mesto', 'Velenje', 'Koper', 'Izola', 'Domžale', 'Kamnik', 'Trbovlje', 'Slovenj Gradec', 'Ptuj', 'Bled', 'Bohinj'];

const interests = [
  'hiking',
  'wine',
  'travel',
  'yoga',
  'photography',
  'art',
  'music',
  'cooking',
  'dancing',
  'fitness',
  'reading',
  'movies',
  'adventure',
  'nature',
  'culture',
  'festivals',
  'socializing',
  'wellness',
  'spirituality',
  'mindfulness'
];

const discretionLevels = ['discreet', 'selective', 'open', 'standard'];

function generateMockUser(index) {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const location = locations[Math.floor(Math.random() * locations.length)];
  const yearOfBirth = 1965 + Math.floor(Math.random() * 40); // 1965-2005
  const dateOfBirth = `${yearOfBirth}-${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`;

  // Random subset of interests
  const userInterests = [];
  for (let i = 0; i < Math.floor(Math.random() * 5) + 2; i++) {
    const interest = interests[Math.floor(Math.random() * interests.length)];
    if (!userInterests.includes(interest)) {
      userInterests.push(interest);
    }
  }

  return {
    email: `user${index}@mockdata.local`,
    password: 'TestPass123!',
    firstName,
    lastName,
    dateOfBirth,
    // Profile data (will be encrypted)
    location,
    interests: userInterests,
    discretionLevel: discretionLevels[Math.floor(Math.random() * discretionLevels.length)],
  };
}

function makeRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function seedDatabase() {
  console.log('🌱 Seeding NEXUS with 100 mock users...\n');

  let successful = 0;
  let failed = 0;
  const users = [];

  // Create 100 users
  for (let i = 1; i <= 100; i++) {
    const mockUser = generateMockUser(i);

    try {
      const res = await makeRequest('POST', '/api/auth/register', mockUser);

      if (res.status === 200) {
        successful++;
        users.push({
          id: res.body.userId,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          location: mockUser.location,
          interests: mockUser.interests,
        });

        if (i % 10 === 0) {
          console.log(`✓ Created ${i} users...`);
        }
      } else if (res.status === 400 && res.body.message?.includes('already exists')) {
        // User already exists
        successful++;
        if (i % 10 === 0) {
          console.log(`✓ ${i} users (some already existed)...`);
        }
      } else {
        failed++;
        console.error(`✗ User ${i}: ${res.body.message || res.status}`);
      }
    } catch (error) {
      failed++;
      console.error(`✗ User ${i} error: ${error.message}`);
    }

    // Rate limiting - small delay
    if (i % 5 === 0) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  console.log(`\n📊 Results: ${successful} successful, ${failed} failed`);
  console.log(`\n✅ Database seeded with ${users.length} unique mock users\n`);

  // Test login with first user
  if (users.length > 0) {
    console.log('🔐 Testing login with first user...');
    const testUser = users[0];
    const loginRes = await makeRequest('POST', '/api/auth/login', {
      email: testUser.email,
      password: 'TestPass123!',
    });

    if (loginRes.status === 200) {
      console.log(`✓ Login successful for ${testUser.firstName} ${testUser.lastName}`);
      console.log(`  Email: ${testUser.email}\n`);
    } else {
      console.log(`✗ Login failed: ${loginRes.body.message}`);
    }
  }

  console.log('📝 Sample user credentials for testing:');
  console.log('   Email: user1@mockdata.local');
  console.log('   Password: TestPass123!');
  console.log('\n🎯 You can now test the full flow:');
  console.log('   1. Visit http://localhost:3001/login');
  console.log('   2. Login with user1@mockdata.local / TestPass123!');
  console.log('   3. Browse /discover to see randomized users');
  console.log('   4. Check /serendipity for AI-matched profiles');
  console.log('   5. Set boundaries in /consent');
  console.log('   6. View transparency report in /transparency\n');
}

seedDatabase().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
