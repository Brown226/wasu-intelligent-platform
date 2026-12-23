import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage: React.FC = () => {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#f5f5f5',
      padding: '20px'
    }}>
      <div style={{
        textAlign: 'center',
        background: 'white',
        padding: '40px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
        maxWidth: '400px'
      }}>
        <h1 style={{ fontSize: '72px', color: '#333', margin: '0 0 20px 0' }}>404</h1>
        <h2 style={{ fontSize: '24px', color: '#666', margin: '0 0 15px 0' }}>页面未找到</h2>
        <p style={{ color: '#888', margin: '0 0 25px 0', lineHeight: 1.6 }}>
          抱歉，您访问的页面不存在或已被移除。
        </p>
        <Link to="/" style={{
          display: 'inline-block',
          padding: '12px 30px',
          backgroundColor: '#007bff',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '4px',
          fontWeight: 500,
          transition: 'background-color 0.3s ease'
        }}>
          返回首页
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
