import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, SafeAreaView } from 'react-native';
import { database } from '../services/database';

export default function FornecedoresScreen() {
  const [fornecedores, setFornecedores] = useState([]);
  const [novoNome, setNovoNome] = useState('');

  const carregarFornecedores = () => {
    try {
      const result = database.getAllSync('SELECT * FROM fornecedores ORDER BY nome ASC');
      setFornecedores(result);
    } catch (error) {
      console.error("Erro ao carregar fornecedores:", error);
    }
  };

  useEffect(() => { carregarFornecedores(); }, []);

  const adicionarFornecedor = () => {
    if (!novoNome.trim()) return;
    try {
      database.runSync('INSERT INTO fornecedores (nome) VALUES (?)', [novoNome.trim()]);
      setNovoNome('');
      carregarFornecedores();
    } catch (error) {
      Alert.alert("Erro", "Este fornecedor já está cadastrado.");
    }
  };

  const deletarFornecedor = (id, nome) => {
    Alert.alert("Excluir", `Remover o fornecedor "${nome}"?`, [
      { text: "Cancelar" },
      { text: "Excluir", style: "destructive", onPress: () => {
        database.runSync('DELETE FROM fornecedores WHERE id = ?', [id]);
        carregarFornecedores();
      }}
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.container}>
        <Text style={styles.label}>Novo Fornecedor</Text>
        
        {/* CORREÇÃO AQUI: Trocado de <div> para <View> */}
        <View style={styles.formRow}>
          <TextInput 
            style={styles.inputField} 
            placeholder="Nome do Fornecedor (Ex: Atacado SP)" 
            value={novoNome} 
            onChangeText={setNovoNome} 
          />
          <TouchableOpacity style={styles.btnAdicionar} onPress={adicionarFornecedor}>
            <Text style={styles.btnText}>+</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Fornecedores Cadastrados</Text>
        <FlatList
          data={fornecedores}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.itemRow}>
              <Text style={styles.itemText}>🏢 {item.nome}</Text>
              <TouchableOpacity onPress={() => deletarFornecedor(item.id, item.nome)}>
                <Text style={{ fontSize: 16 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  formRow: { flexDirection: 'row', marginBottom: 25 },
  inputField: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, fontSize: 15, backgroundColor: '#fff' },
  btnAdicionar: { backgroundColor: '#2e6330', width: 48, marginLeft: 10, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#2e6330', marginBottom: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
  itemText: { fontSize: 15, color: '#333', fontWeight: '500' }
});