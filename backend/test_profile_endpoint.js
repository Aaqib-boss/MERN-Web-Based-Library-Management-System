const run = async () => {
  try {
    // 1. Login to get token
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'john.doe@email.com', password: 'member123' })
    });
    
    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      console.log('Login failed:', loginData);
      return;
    }
    
    const token = loginData.token;
    console.log('Logged in successfully, token obtained');
    
    // 2. Fetch profile using GET /api/members/profile
    const profileRes = await fetch('http://localhost:5000/api/members/profile', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('Profile GET response status:', profileRes.status);
    const profileData = await profileRes.json();
    console.log('Profile GET response user:', profileData.user ? {
      id: profileData.user.id,
      name: profileData.user.name,
      email: profileData.user.email,
      role: profileData.user.role,
      avatarLength: profileData.user.avatar ? profileData.user.avatar.length : 0
    } : null);
    
  } catch (error) {
    console.error('Error:', error);
  }
};

run();
