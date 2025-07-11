// Função para verificar se o token JWT está expirado
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  } catch (error) {
    console.error('Error parsing token:', error);
    return true; // Se não conseguir parsear, considere expirado
  }
}

// Função para fazer logout sem depender do contexto
export function performLogout() {
  localStorage.removeItem('auth_token');
  window.location.href = '/';
}

// Função para lidar com erros de autenticação
export function handleAuthError(error: any, logout?: () => void) {
  // Verificar se é erro 401 ou 403 (unauthorized/forbidden)
  if (error.message?.includes('401') || error.message?.includes('403')) {
    if (logout) {
      logout();
    } else {
      performLogout();
    }
    return true;
  }
  
  // Verificar se é erro de token expirado
  if (error.message?.includes('jwt expired') || error.message?.includes('token expired')) {
    if (logout) {
      logout();
    } else {
      performLogout();
    }
    return true;
  }
  
  return false;
}

// Função para verificar token antes de fazer requisições
export function checkTokenBeforeRequest(logout?: () => void): boolean {
  const token = localStorage.getItem('auth_token');
  
  if (!token) {
    if (logout) {
      logout();
    } else {
      performLogout();
    }
    return false;
  }
  
  if (isTokenExpired(token)) {
    if (logout) {
      logout();
    } else {
      performLogout();
    }
    return false;
  }
  
  return true;
}

export function isUnauthorizedError(error: Error): boolean {
  return /^401: .*Unauthorized/.test(error.message);
}