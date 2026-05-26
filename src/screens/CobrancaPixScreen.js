import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, SafeAreaView, Alert, Clipboard } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

export default function CobrancaPixScreen() {
  const [chave, setChave] = useState('');
  const [nomeBeneficiario, setNomeBeneficiario] = useState('Henrique V Santos');
  const [cidade, setCidade] = useState('Jaboatao');
  const [valor, setValor] = useState('');
  const [pixString, setPixString] = useState('');

  // Helper simples para estruturar o padrão Copia e Cola do BACEN
  const gerarPixCopiaECola = () => {
    if (!chave || !valor) {
      Alert.alert("Erro", "Preencha a sua Chave Pix e o Valor da cobrança.");
      return;
    }

    const formatadoValor = parseFloat(valor).toFixed(2);
    
    // Montagem simplificada das tags padrão EMV do Pix
    const txtNome = nomeBeneficiario.substring(0, 25).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const txtCidade = cidade.substring(0, 15).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    // Estrutura básica Payload Pix
    const part1 = "00020101021226";
    const merchantAccount = `0014br.gov.bcb.pix01${String(chave.length).padStart(2, '0')}${chave}`;
    const part2 = `52040000530398654${String(formatadoValor.length).padStart(2, '0')}${formatadoValor}5802BR59${String(txtNome.length).padStart(2, '0')}${txtNome}60${String(txtCidade.length).padStart(2, '0')}${txtCidade}62070503***6304`;
    
    // Junção final para o QR Code
    const stringCompleta = part1 + String(merchantAccount.length).padStart(2, '0') + merchantAccount + part2;
    setPixString(stringCompleta);
  };

  const copiarCodigo = () => {
    Clipboard.setString(pixString);
    Alert.alert("Copiado!", "Código Pix Copia e Cola copiado para a área de transferência.");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Criar Cobrança Instantânea Pix</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Sua Chave Pix (E-mail, Telefone ou CPF)</Text>
          <TextInput style={styles.inputField} placeholder="Ex: seugmail@gmail.com" value={chave} onChangeText={setChave} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Valor a Cobrar (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={valor} onChangeText={setValor} />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>Nome Beneficiário</Text>
            <TextInput style={styles.inputField} value={nomeBeneficiario} onChangeText={setNomeBeneficiario} />
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
            <Text style={styles.label}>Cidade</Text>
            <TextInput style={styles.inputField} value={cidade} onChangeText={setCidade} />
          </View>
        </View>

        <TouchableOpacity style={styles.btnGerar} onPress={gerarPixCopiaECola}>
          <Text style={styles.btnText}>⚡ Gerar QR Code Pix</Text>
        </TouchableOpacity>

        {pixString ? (
          <View style={styles.qrContainer}>
            <QRCode value={pixString} size={180} color="#000" backgroundColor="#fff" />
            
            <TouchableOpacity style={styles.btnCopiar} onPress={copiarCodigo}>
              <Text style={styles.btnCopiarText}>📋 Copiar Código Pix Copia e Cola</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#2e6330', marginBottom: 20 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 5 },
  inputField: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, fontSize: 15, backgroundColor: '#fff' },
  row: { flexDirection: 'row' },
  btnGerar: { backgroundColor: '#2e6330', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  qrContainer: { alignItems: 'center', marginTop: 30, padding: 20, backgroundColor: '#f8f9fa', borderRadius: 12, borderWidth: 1, borderColor: '#eee' },
  btnCopiar: { marginTop: 20, backgroundColor: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#2e6330', width: '100%', alignItems: 'center' },
  btnCopiarText: { color: '#2e6330', fontWeight: 'bold', fontSize: 14 }
});