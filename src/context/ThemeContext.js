import React, { createContext, useContext } from 'react';

// Paleta de cores padrão estável para evitar erros de leitura
export const coresEstilo = {
  background: '#f4f5f7',
  surface: '#ffffff',
  textPrincipal: '#111827',
  textSecundario: '#6b7280',
  border: '#e5e7eb',
  verdeApp: '#2e6330', // O verde padrão do GiroPro
  textoVerde: '#137333',
};

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  // Retorna apenas a paleta clara estável para as abas consumirem nativamente
  return (
    <ThemeContext.Provider value={{ cores: coresEstilo }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Hook que os navegadores chamam para buscar as cores
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    // Caso falte o Provider por erro de importação, retorna as cores padrão como garantia
    return { cores: coresEstilo };
  }
  return context;
}