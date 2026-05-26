import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text } from 'react-native'; // Importado o Text correto aqui
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { initDatabase } from './src/services/database';
//Telas
import LoginScreen from "./src/screens/LoginScreen";
import HomeScreen from "./src/screens/HomeScreen";
import ListagemScreen from './src/screens/ListagemScreen';
import CadastroScreen from './src/screens/CadastroScreen';
import VendasListagemScreen from './src/screens/VendasListagemScreen';
import VendaFormScreen from './src/screens/VendasFormScreen';
import FornecedoresScreen from './src/screens/FornecedorScreen';
import ContasScreen from './src/screens/ContaScreen';
import CobrancaPixScreen from './src/screens/CobrancaPixScreen';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function HomeTabs({ route }) {
  const insets = useSafeAreaInsets();
  const { efetuarLogout } = route.params;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#2e6330',
        tabBarInactiveTintColor: '#7c7c7c',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e1e1e1',
          height: 65 + (insets.bottom > 0 ? insets.bottom - 10 : 10),
          paddingBottom: insets.bottom > 0 ? insets.bottom : 12,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: '#2e6330',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Tab.Screen 
        name="InicioTab" 
        component={HomeScreen} 
        initialParams={{ efetuarLogout }}
        options={{ 
          title: 'GiroPro',
          tabBarLabel: 'Início',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>🏠</Text>
        }} 
      />
      <Tab.Screen 
        name="ProdutosTab" 
        component={ListagemScreen} 
        options={{ 
          title: 'Estoque de Produtos',
          tabBarLabel: 'Produtos',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>📦</Text>
        }} 
      />
      <Tab.Screen 
        name="VendasTab" 
        component={VendasListagemScreen} 
        options={{ 
          title: 'Vendas Realizadas',
          tabBarLabel: 'Vendas',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>💰</Text>
        }} 
      />
      <Tab.Screen 
        name="FornecedoresTab" 
        component={FornecedoresScreen} 
        options={{ 
          title: 'Fornecedores',
          tabBarLabel: 'Contatos',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>🏢</Text>
        }} 
      />
      <Tab.Screen 
        name="ContasTab" 
        component={ContasScreen} 
        options={{ 
          title: 'Canais de Recebimento',
          tabBarLabel: 'Contas',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>💳</Text>
        }} 
      />
      <Tab.Screen 
        name="PixTab" 
        component={CobrancaPixScreen} 
        options={{ 
          title: 'Cobrança Pix',
          tabBarLabel: 'Pix',
          tabBarIcon: ({ focused }) => <Text style={{ fontSize: focused ? 20 : 18 }}>⚡</Text>
        }} 
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [dbCarregado, setDbCarregado] = useState(false);
  const [isLogado, setIsLogado] = useState(false); // Estado de controle de Acesso

  useEffect(() => {
    try {
      initDatabase();
      setDbCarregado(true);
    } catch (error) {
      console.error("Erro ao iniciar o banco de dados:", error);
    }
  }, []);

  if (!dbCarregado) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f5f7' }}>
        <ActivityIndicator size="large" color="#2e6330" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: true }}>
          {!isLogado ? (
            // Fluxo Deslogado
            <Stack.Screen 
              name="Login" 
              component={LoginScreen} 
              initialParams={{ efetuarLogin: () => setIsLogado(true) }}
              options={{ headerShown: false }} 
            />
          ) : (
            // Fluxo Logado e Autenticado
            <>
              <Stack.Screen 
                name="Home" 
                component={HomeTabs} 
                initialParams={{ efetuarLogout: () => setIsLogado(false) }}
                options={{ headerShown: false }} 
              />
              <Stack.Screen name="Cadastro" component={CadastroScreen} options={{ title: 'Estoque — Produto', headerBackTitleVisible: false }} />
              <Stack.Screen name="FormVenda" component={VendaFormScreen} options={{ title: 'Detalhes da Venda', headerBackTitleVisible: false }} />
              <Stack.Screen name="Fornecedores" component={FornecedoresScreen} options={{ title: 'Gerenciar Fornecedores' }} />
              <Stack.Screen name="Contas" component={ContasScreen} options={{ title: 'Gerenciar Contas Correntes' }} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}