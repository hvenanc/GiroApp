import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Ionicons } from '@expo/vector-icons';
import { ThemeProvider, useTheme } from './src/context/ThemeContext'; 
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from './src/services/supabaseConfig';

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

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function HomeTabs() {
  const insets = useSafeAreaInsets();
  const { cores } = useTheme(); 

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: cores.verdeApp,
        tabBarInactiveTintColor: cores.textSecundario,
        tabBarStyle: {
          backgroundColor: cores.surface,
          borderTopWidth: 1,
          borderTopColor: cores.border,
          height: 65 + (insets.bottom > 0 ? insets.bottom - 10 : 10),
          paddingBottom: insets.bottom > 0 ? insets.bottom : 12,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: cores.surface, borderBottomWidth: 1, borderBottomColor: cores.border, shadowOpacity: 0 },
        headerTintColor: cores.verdeApp,
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Tab.Screen 
        name="InicioTab" 
        component={HomeScreen} 
        options={{ 
          title: 'GiroPro', 
          tabBarLabel: 'Início', 
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-sharp" size={size} color={color} />
          ) 
        }} 
      />
      
      <Tab.Screen 
        name="ProdutosTab" 
        component={ListagemScreen} 
        options={{ 
          title: 'Estoque de Produtos', 
          tabBarLabel: 'Produtos', 
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cube-sharp" size={size} color={color} />
          ) 
        }} 
      />
      
      <Tab.Screen 
        name="VendasTab" 
        component={VendasListagemScreen} 
        options={{ 
          title: 'Vendas Realizadas', 
          tabBarLabel: 'Vendas', 
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cash-sharp" size={size} color={color} />
          ) 
        }} 
      />
      
      <Tab.Screen 
        name="FornecedoresTab" 
        component={FornecedoresScreen} 
        options={{ 
          title: 'Fornecedores', 
          tabBarLabel: 'Contatos', 
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="people" size={size} color={color} />
          ) 
        }} 
      />
      
      <Tab.Screen 
        name="ContasTab" 
        component={ContasScreen} 
        options={{ 
          title: 'Canais de Recebimento', 
          tabBarLabel: 'Contas', 
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="card-sharp" size={size} color={color} />
          ) 
        }} 
      />
      
      <Tab.Screen 
        name="PixTab" 
        component={CobrancaPixScreen} 
        options={{ 
          title: 'Cobrança Pix', 
          tabBarLabel: 'Pix', 
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="pix" size={size} color={color} />
          ) 
        }} 
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessao(session);
      setCarregando(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessao(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f5f7' }}>
        <ActivityIndicator size="large" color="#2e6330" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator>
          {sessao == null ? (
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          ) : (
            <>
              <Stack.Screen name="Home" component={HomeTabs} options={{ headerShown: false }} />
              <Stack.Screen name="Cadastro" component={CadastroScreen} options={{ title: 'Estoque — Produto', headerBackTitleVisible: false }} />
              <Stack.Screen name="FormVenda" component={VendaFormScreen} options={{ title: 'Detalhes da Venda', headerBackTitleVisible: false }} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}