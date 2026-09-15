import Cookies from 'js-cookie';

export default function setAuthCookies(token: string, refreshToken: string) {
  Cookies.set('token', token, { path: '/', secure: true });
  Cookies.set('refreshToken', refreshToken, { path: '/', secure: true });
}
