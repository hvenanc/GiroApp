import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, Alert, SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabaseConfig';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [isRegistro, setIsRegistro] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const handleAutenticacao = async () => {
    if (!email || !senha) {
      Alert.alert('Erro', 'Preencha todos os campos.');
      return;
    }

    setCarregando(true);
    const emailLimpo = email.trim();

    if (isRegistro) {
      const { error } = await supabase.auth.signUp({ email: emailLimpo, password: senha });
      setCarregando(false);
      if (error) Alert.alert('Erro no Cadastro', error.message);
      else Alert.alert('Sucesso', 'Conta criada! Caso configurado, confirme seu e-mail.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: emailLimpo, password: senha });
      setCarregando(false);
      if (error) Alert.alert('Erro de Acesso', 'E-mail ou senha incorretos.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>📦 Giro<Text style={{ color: '#38761d' }}>Pro</Text></Text>
          <Text style={styles.subtile}>Gerencie sua Vendas</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>{isRegistro ? 'Criar Nova Conta' : 'Acessar Sistema'}</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-mail</Text>
            <TextInput style={styles.input} placeholder="seu@email.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Senha</Text>
            <TextInput style={styles.input} placeholder="Mínimo 6 dígitos" secureTextEntry value={senha} onChangeText={setSenha} />
          </View>

          <TouchableOpacity style={styles.btnEntrar} onPress={handleAutenticacao} disabled={carregando}>
            {carregando ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{isRegistro ? 'Registrar' : 'Entrar'}</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnAlternar} onPress={() => setIsRegistro(!isRegistro)}>
            <Text style={styles.txtAlternar}>
              {isRegistro ? 'Já tem uma conta? Entre aqui' : 'Não tem conta? Cadastre-se'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 30 },
  logoContainer: { alignItems: 'center', marginBottom: 30 },
  logoText: { fontSize: 36, fontWeight: 'bold', color: '#2e6330' },
  subtile: { fontSize: 14, color: '#666', marginTop: 5 },
  form: { backgroundColor: '#fff', padding: 25, borderRadius: 16, elevation: 3 },
  formTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20, color: '#333', textAlign: 'center' },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 15, backgroundColor: '#fafafa' },
  btnEntrar: { backgroundColor: '#2e6330', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  btnAlternar: { marginTop: 15, alignItems: 'center' },
  txtAlternar: { color: '#0056b3', fontSize: 13, fontWeight: '500' }
});