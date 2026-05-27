import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, ActivityIndicator } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';

export default function ContasScreen() {
  const isFocused = useIsFocused();
  const [nome, setNome] = useState('');
  const [contasComSaldo, setContasComSaldo] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (isFocused) {
      buscarContasESaldos();
    }
  }, [isFocused]);

  const buscarContasESaldos = async () => {
    try {
      setCarregando(true);
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Pega todas as contas criadas pelo usuário
      const { data: dbContas, error: errContas } = await supabase
        .from('contas_recebimento')
        .select('*')
        .eq('user_id', user.id)
        .order('nome', { ascending: true });

      if (errContas) throw errContas;

      // 2. Pega apenas as vendas que foram marcadas como RECEBIDAS (recebido = true)
      const { data: dbVendas, error: errVendas } = await supabase
        .from('vendas')
        .select('conta_recebimento, valor_venda_real')
        .eq('user_id', user.id)
        .eq('recebido', true);

      if (errVendas) throw errVendas;

      // 3. Processa e mapeia os saldos calculados para cada conta respectiva
      const listaMapeada = dbContas.map(conta => {
        let saldoCalculado = 0;

        dbVendas.forEach(venda => {
          // Se o nome da conta registrado na venda bater com o nome desta conta, computa o valor
          if (venda.conta_recebimento && venda.conta_recebimento.toLowerCase().trim() === conta.nome.toLowerCase().trim()) {
            saldoCalculado += parseFloat(venda.valor_venda_real) || 0;
          }
        });

        return {
          ...conta,
          saldo: saldoCalculado
        };
      });

      setContasComSaldo(listaMapeada);
    } catch (e) {
      Alert.alert('Erro ao calcular saldos', e.message);
    } finally {
      setCarregando(false);
    }
  };

  const adicionarConta = async () => {
    if (!nome.trim()) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('contas_recebimento').insert([{ user_id: user.id, nome: nome.trim() }]);
      if (error) throw error;

      setNome('');
      buscarContasESaldos();
    } catch (e) {
      Alert.alert('Erro ao cadastrar', e.message);
    }
  };

  const deletarConta = async (id) => {
    Alert.alert('Remover Canal', 'Quer apagar esta conta? O histórico de vendas não será afetado.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Deletar', style: 'destructive', onPress: async () => {
          await supabase.from('contas_recebimento').delete().eq('id', id);
          buscarContasESaldos();
        }}
    ]);
  };

  if (carregando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2e6330" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Gerenciador de Caixas e Contas</Text>
      
      <View style={styles.formInline}>
        <TextInput style={styles.input} placeholder="Ex: Banco Inter, Dinheiro Vivo" value={nome} onChangeText={setNome} />
        <TouchableOpacity style={styles.btn} onPress={adicionarConta}><Text style={styles.btnText}>+</Text></TouchableOpacity>
      </View>

      <FlatList
        data={contasComSaldo}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<Text style={styles.empty}>Nenhum canal financeiro criado.</Text>}
        renderItem={({ item }) => (
          <View style={styles.linhaCard}>
            <View style={styles.esquerda}>
              <Text style={styles.itemText}>💳 {item.nome}</Text>
              <Text style={styles.saldoLabel}>Saldo Líquido Recebido</Text>
            </View>
            <View style={styles.direita}>
              <Text style={[styles.saldoValor, { color: item.saldo > 0 ? '#2e6330' : '#666' }]}>
                R$ {item.saldo.toFixed(2)}
              </Text>
              <TouchableOpacity onPress={() => deletarConta(item.id)} style={styles.btnLixo}>
                <Text style={{ fontSize: 14 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f7', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  titulo: { fontSize: 15, fontWeight: 'bold', marginBottom: 12, color: '#333' },
  formInline: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  input: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, fontSize: 15 },
  btn: { backgroundColor: '#2e6330', width: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  empty: { textAlign: 'center', color: '#888', marginTop: 30 },
  linhaCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, alignItems: 'center', elevation: 1 },
  esquerda: { flex: 1 },
  itemText: { fontSize: 16, fontWeight: 'bold', color: '#222' },
  saldoLabel: { fontSize: 11, color: '#9ca3af', marginTop: 4, fontWeight: '500' },
  direita: { alignItems: 'flex-end', flexDirection: 'row', gap: 15, alignItems: 'center' },
  saldoValor: { fontSize: 16, fontWeight: 'bold' },
  btnLixo: { backgroundColor: '#fdeeed', padding: 8, borderRadius: 6 }
});