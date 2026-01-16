import { useState } from 'react';
import api from './api';
import { useNavigate } from 'react-router-dom';

function Signup() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user'); // Default to user
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      await api.post('/signup', { username, password, role });
      alert('Account created! Please login.');
      navigate('/');
    } catch (error) {
      alert('Signup failed! Username might be taken.');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '400px', margin: 'auto' }}>
      <h1>Create Account</h1>
      <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <input 
          type="text" placeholder="Username" 
          onChange={(e) => setUsername(e.target.value)} required
          style={{ padding: '8px' }}
        />
        <input 
          type="password" placeholder="Password" 
          onChange={(e) => setPassword(e.target.value)} required
          style={{ padding: '8px' }}
        />
        
        <select onChange={(e) => setRole(e.target.value)} style={{ padding: '8px' }}>
          <option value="user">User (Employee)</option>
          <option value="admin">Admin (IT Support)</option>
        </select>

        <button type="submit" style={{ padding: '10px', background: 'blue', color: 'white', border: 'none' }}>
          Sign Up
        </button>
      </form>
      
      <p style={{ marginTop: '1rem' }}>
        Already have an account? <a href="/">Login here</a>
      </p>
    </div>
  );
}

export default Signup;