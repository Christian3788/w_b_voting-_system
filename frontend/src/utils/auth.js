export function getAuth() {
  const token = localStorage.getItem('voting_token');
  const user = localStorage.getItem('voting_user');
  return { token, user: user ? JSON.parse(user) : null };
}

export function setAuth({ token, user }) {
  localStorage.setItem('voting_token', token);
  localStorage.setItem('voting_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('voting_token');
  localStorage.removeItem('voting_user');
}
