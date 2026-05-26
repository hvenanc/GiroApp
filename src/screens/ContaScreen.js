import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, SafeAreaView } from 'react-native';
import { database } from '../services/database';

export default function ContasScreen() {
  const [contas, setContas] = useState([]);
  const [novaConta, setNovaConta] = useState('');

  const carregarContas = () => {
    const result = database.getAllSync('SELECT * FROM contas_recebimento ORDER BY nome ASC');
    setContas(result);
  };

  useEffect(() => { carregarContas(); }, []);

  const adicionarConta = () => {
    if (!novaConta.trim()) return;
    try {
      database.runSync('INSERT INTO contas_recebimento (nome) VALUES (?)', [novaConta.trim()]);
      setNovaConta('');
      carregarContas();
    } catch (error) {
      Alert.alert("Erro", "Esta conta já está cadastrada.");
    }
  };

  const deletarConta = (id, nome) => {
    Alert.alert("Excluir Conta", `Remover a conta "${nome}"?`, [
      { text: "Cancelar" },
      { text: "Excluir", style: "destructive", onPress: () => {
        database.runSync('DELETE FROM contas_recebimento WHERE id = ?', [id]);
        carregarContas();
      }}
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.container}>
        <Text style={styles.label}>Nova Conta de Recebimento</Text>
        <View style={styles.formRow}>
          <TextInput 
            style={styles.inputField} 
            placeholder="Ex: NuBank Corrente" 
            value={novaConta} 
            onChangeText={setNovaConta} 
          />
          <TouchableOpacity style={styles.btnAdicionar} onPress={adicionarConta}>
            <Text style={styles.btnText}>+</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Suas Contas Ativas</Text>
        <FlatList
          data={contas}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.itemRow}>
              <Text style={styles.itemText}>💳 {item.nome}</Text>
              <TouchableOpacity onPress={() => deletarConta(item.id, item.nome)}>
                <Text style={{ fontSize: 16 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  formRow: { flexDirection: 'row', marginBottom: 25 },
  inputField: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, fontSize: 15 },
  btnAdicionar: { backgroundColor: '#2e6330', width: 48, marginLeft: 10, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#2e6330', marginBottom: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
  itemText: { fontSize: 14, color: '#333', fontWeight: '500', flex: 1, paddingRight: 10 }
});