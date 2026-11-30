import api from './axiosConfig';
import { jwtDecode } from 'jwt-decode';

export const loginUser = async (data) => {
  try {
    const response = await api.post('/auth/login', data);
    const { token } = response.data;
    const decoded = jwtDecode(token);

    localStorage.setItem('token', token);
    localStorage.setItem('username', decoded.sub);
    localStorage.setItem('userId', decoded.userId);
    localStorage.setItem('role', decoded.role);
    localStorage.setItem('exp', decoded.exp);

    return response;
  } catch (error) {
    throw error;
  }
};