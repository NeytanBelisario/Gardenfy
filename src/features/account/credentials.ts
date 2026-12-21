export function normalizeEmail(email: string) {
  const address = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
}

export function validateRegistration(name: string, password: string) {
  if (name.trim().length < 2 || name.trim().length > 40) {
    return 'Informe um nome de usuário com 2 a 40 caracteres.';
  }
  return validateNewPassword(password);
}

export function validateNewPassword(password: string) {
  return password.length < 8 ? 'Use pelo menos 8 caracteres na senha.' : null;
}
