import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, Alert, SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';

export default function LoginScreen({ navigation, route }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  
  const { efetuarLogin } = route.params;

  const handleLogin = () => {
    // Validação simples (Substitua pela sua lógica ou API no futuro)
    if (email.trim() === 'admin' && senha === '1234') {
      efetuarLogin();
    } else {
      Alert.alert('Erro de Acesso', 'Usuário ou senha incorretos.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>📦 Giro<Text style={{ color: '#38761d' }}>Pro</Text></Text>
          <Text style={styles.subtile}>Gerenciador de Estoque e Vendas</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Usuário ou E-mail</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Digite seu usuário" 
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Senha</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Digite sua senha" 
              secureTextEntry
              value={senha}
              onChangeText={setSenha}
            />
          </View>

          <TouchableOpacity style={styles.btnEntrar} onPress={handleLogin}>
            <Text style={styles.btnText}>Entrar no Sistema</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 30 },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logoText: { fontSize: 36, fontWeight: 'bold', color: '#2e6330' },
  subtile: { fontSize: 14, color: '#666', marginTop: 5 },
  form: { backgroundColor: '#fff', padding: 25, borderRadius: 16, elevation: 3 },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 15, backgroundColor: '#fafafa' },
  btnEntrar: { backgroundColor: '#2e6330', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});