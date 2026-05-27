import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert } from 'react-native';
import { supabase } from '../services/supabaseConfig';

export default function FornecedoresScreen() {
  const [nome, setNome] = useState('');
  const [fornecedores, setFornecedores] = useState([]);

  useEffect(() => {
    buscarFornecedores();
  }, []);

  const buscarFornecedores = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('fornecedores').select('*').eq('user_id', user.id).order('nome', { ascending: true });
    setFornecedores(data || []);
  };

  const adicionar = async () => {
    if (!nome.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase.from('fornecedores').insert([{ user_id: user.id, nome: nome.trim() }]);
    if (error) Alert.alert('Erro', error.message);
    else {
      setNome('');
      buscarFornecedores();
    }
  };

  const deletar = async (id) => {
    await supabase.from('fornecedores').delete().eq('id', id);
    buscarFornecedores();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Lista de Contatos de Fornecedores</Text>
      <View style={styles.formInline}>
        <TextInput style={styles.input} placeholder="Nome do Fornecedor" value={nome} onChangeText={setNome} />
        <TouchableOpacity style={styles.btn} onPress={adicionar}><Text style={styles.btnText}>+</Text></TouchableOpacity>
      </View>

      <FlatList
        data={fornecedores}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.linha}>
            <Text style={styles.itemText}>🏢 {item.nome}</Text>
            <TouchableOpacity onPress={() => deletar(item.id)}><Text style={{ fontSize: 16 }}>🗑️</Text></TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7', padding: 20 },
  titulo: { fontSize: 15, fontWeight: 'bold', marginBottom: 12 },
  formInline: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  input: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  btn: { backgroundColor: '#2e6330', width: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  linha: { backgroundColor: '#fff', padding: 15, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }
});