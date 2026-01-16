// src/Dashboard.jsx
import { useEffect, useState, useRef } from 'react';
import api from './api';
import { jwtDecode } from "jwt-decode";
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [role, setRole] = useState('');
  const [newTicket, setNewTicket] = useState({ title: '', description: '' });
  const [notification, setNotification] = useState(null);
  const socketRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/'); return; }
    
    try {
      const decoded = jwtDecode(token);
      setRole(decoded.role);
      if (decoded.role === 'admin') connectWebSocket();
    } catch { navigate('/'); }
    
    fetchTickets();
  }, []);

  const connectWebSocket = () => {
    const ws = new WebSocket("ws://127.0.0.1:8000/ws");
    ws.onmessage = (event) => {
      setNotification(event.data);
      setTimeout(() => setNotification(null), 5000);
      fetchTickets();
    };
    socketRef.current = ws;
  };

  const fetchTickets = async () => {
    try {
      const res = await api.get('/tickets');
      setTickets(res.data);
    } catch (err) { console.error(err); }
  };

  const createTicket = async () => {
    if (!newTicket.description) return;
    await api.post('/tickets', newTicket);
    setNewTicket({ title: '', description: '' });
    fetchTickets();
    alert("Ticket Submitted!");
  };

  const resolveTicket = async (id) => {
    await api.patch(`/tickets/${id}?status=RESOLVED`);
    fetchTickets();
  };

  const logout = () => {
    localStorage.removeItem('token');
    if (socketRef.current) socketRef.current.close();
    navigate('/');
  };

  // --- FORCE FULL SCREEN STYLES ---
  const styles = {
    fullScreenContainer: {
      position: 'fixed', // Forces it to take screen space
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: '#f3f4f6', // Light Gray Background
      overflowY: 'auto', // Allows scrolling
      fontFamily: 'Arial, sans-serif',
      color: '#000' // Forces Text to be BLACK
    },
    navBar: {
      backgroundColor: '#1f2937', // Dark Gray Header
      color: 'white',
      padding: '15px 30px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    contentArea: {
      maxWidth: '1200px', // Prevents it from being too wide on huge screens
      margin: '0 auto',   // Centers content
      padding: '30px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', // Responsive Grid
      gap: '20px'
    },
    card: {
      backgroundColor: 'white',
      padding: '20px',
      borderRadius: '8px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
      border: '1px solid #e5e7eb',
      color: '#000' // Ensures text inside card is black
    },
    input: {
      width: '100%',
      padding: '10px',
      marginBottom: '10px',
      border: '1px solid #ccc',
      borderRadius: '4px',
      boxSizing: 'border-box'
    },
    btnPrimary: {
      backgroundColor: '#2563eb', // Blue
      color: 'white',
      border: 'none',
      padding: '10px 20px',
      borderRadius: '4px',
      cursor: 'pointer',
      width: '100%',
      fontWeight: 'bold'
    },
    btnDanger: {
      backgroundColor: '#dc2626', // Red
      color: 'white',
      border: 'none',
      padding: '5px 15px',
      borderRadius: '4px',
      cursor: 'pointer'
    },
    alertPopup: {
      position: 'fixed',
      top: '80px', // Below navbar
      right: '20px',
      backgroundColor: '#ef4444',
      color: 'white',
      padding: '15px 25px',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      zIndex: 1000,
      fontWeight: 'bold'
    }
  };

  return (
    <div style={styles.fullScreenContainer}>
      
      {/* ALERT POPUP */}
      {notification && <div style={styles.alertPopup}>🔔 {notification}</div>}

      {/* NAVBAR */}
      <div style={styles.navBar}>
        <h2 style={{ margin: 0 }}>Triage System</h2>
        <button onClick={logout} style={styles.btnDanger}>Logout</button>
      </div>

      {/* MAIN CONTENT */}
      <div style={styles.contentArea}>
        
        {/* ADMIN VIEW */}
        {role === 'admin' ? (
          <div>
            <h3 style={{ marginBottom: '20px', color: '#374151' }}>Admin Dashboard (Live)</h3>
            <div style={styles.grid}>
              {tickets.map((t) => (
                <div key={t.id} style={{ 
                  ...styles.card, 
                  borderLeft: t.priority === 'High' ? '6px solid #dc2626' : '6px solid #10b981' 
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>#{t.id}</strong>
                    <span style={{ 
                      backgroundColor: t.priority === 'High' ? '#fee2e2' : '#d1fae5', 
                      color: t.priority === 'High' ? '#dc2626' : '#047857',
                      padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' 
                    }}>
                      {t.priority}
                    </span>
                  </div>
                  
                  <h4 style={{ margin: '10px 0', fontSize: '1.1rem' }}>{t.title}</h4>
                  <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '15px' }}>{t.description}</p>
                  
                  <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '10px' }}>
                    Reported by: <b>{t.owner}</b>
                  </div>

                  {t.status !== 'RESOLVED' ? (
                    <button onClick={() => resolveTicket(t.id)} style={{...styles.btnPrimary, backgroundColor: '#10b981'}}>
                      Mark Resolved
                    </button>
                  ) : (
                    <div style={{ textAlign: 'center', color: '#10b981', fontWeight: 'bold' }}>✅ Resolved</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* USER VIEW */
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <div style={styles.card}>
              <h3 style={{ marginTop: 0 }}>Submit an Issue</h3>
              <input 
                style={styles.input} 
                placeholder="Title (e.g., Cannot Login)" 
                value={newTicket.title}
                onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
              />
              <textarea 
                style={{ ...styles.input, height: '100px', fontFamily: 'Arial' }} 
                placeholder="Details..." 
                value={newTicket.description}
                onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
              />
              <button onClick={createTicket} style={styles.btnPrimary}>Submit Ticket</button>
            </div>

            <h3 style={{ marginTop: '30px', color: '#374151' }}>My History</h3>
            {tickets.length === 0 && <p style={{color:'#666'}}>No tickets yet.</p>}
            
            {tickets.map((t) => (
              <div key={t.id} style={{ ...styles.card, marginBottom: '15px', padding: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{t.title}</strong>
                  <span style={{ 
                    color: t.status === 'RESOLVED' ? '#10b981' : '#f59e0b', 
                    fontWeight: 'bold' 
                  }}>
                    {t.status}
                  </span>
                </div>
                <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: '#666' }}>{t.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;