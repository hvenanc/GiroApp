import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { initDatabase } from './src/services/database';
import ListagemScreen from './src/screens/ListagemScreen';
import CadastroScreen from './src/screens/CadastroScreen';

const Stack = createStackNavigator();

export default function App() {
  const [dbCarregado, setDbCarregado] = useState(false);

  useEffect(() => {
    try {
      initDatabase(); // Cria a tabela imediatamente
      setDbCarregado(true); // Libera o app
    } catch (error) {
      console.error("Erro ao iniciar o banco:", error);
    }
  }, []);

  // Enquanto o banco cria as tabelas, mostra uma tela de carregamento
  if (!dbCarregado) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2e6330" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="GiroPro">
        <Stack.Screen 
          name="GiroPro" 
          component={ListagemScreen} 
          options={{ 
            title: 'GiroPro', 
            headerStyle: { backgroundColor: '#fff' }, 
            headerTintColor: '#2e6330', 
            headerTitleStyle: { fontWeight: 'bold' } 
          }} 
        />
        <Stack.Screen 
          name="Cadastro" 
          component={CadastroScreen} 
          options={{ title: 'Adicionar ao Estoque' }} 
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}