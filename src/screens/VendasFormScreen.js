import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, SafeAreaView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Checkbox from 'expo-checkbox';
import { useNavigation, useRoute } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';

export default function VendaFormScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const produtoOriginal = route.params?.produto;

  const obterDataHoje = () => {
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const ano = hoje.getFullYear();
    return `${dia}/${mes}/${ano}`;
  };

  const [plataforma, setPlataforma] = useState('Mercado Livre');
  const [contaRecebimento, setContaRecebimento] = useState('');
  const [valorVendaReal, setValorVendaReal] = useState(produtoOriginal ? produtoOriginal.valor_venda.toString() : '');
  const [termoGarantia, setTermoGarantia] = useState('');
  
  const [recebido, setRecebido] = useState(true);
  const [dataVenda, setDataVenda] = useState(obterDataHoje());
  const [dataRecebimento, setDataRecebimento] = useState(obterDataHoje());

  const [contas, setContas] = useState([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    buscarContasDoUsuario();
  }, []);

  useEffect(() => {
    if (!recebido) {
      setDataRecebimento('');
    } else {
      setDataRecebimento(obterDataHoje());
    }
  }, [recebido]);

  const buscarContasDoUsuario = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('contas_recebimento')
        .select('*')
        .eq('user_id', user.id)
        .order('nome', { ascending: true });
      
      if (error) throw error;

      if (data && data.length > 0) {
        setContas(data);
        setContaRecebimento(data[0].nome);
      }
    } catch (err) {
      console.error("Erro ao buscar contas:", err.message);
    }
  };

  // TRATAMENTO DA VÍRGULA COMPATÍVEL COM CASAS DECIMAIS BRASILEIRAS
  const converterParaFloatSeguro = (texto) => {
    if (!texto) return 0;
    return parseFloat(texto.toString().replace(',', '.')) || 0;
  };

  const executarVenda = async () => {
    if (!valorVendaReal || !contaRecebimento || !dataVenda) {
      Alert.alert('Atenção', 'Por favor, informe o Valor Real, a Conta de Destino e a Data da Venda.');
      return;
    }

    if (recebido && !dataRecebimento) {
      Alert.alert('Atenção', 'Insira a Data de Recebimento ou desmarque se o pagamento for pendente.');
      return;
    }

    try {
      setSalvando(true);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        Alert.alert("Erro de Sessão", "Usuário não identificado.");
        return;
      }

      // CORREÇÃO CRÍTICA: Convertendo valores limpando a vírgula para manter as casas decimais
      const valorVendaNum = converterParaFloatSeguro(valorVendaReal);
      const valorInvestidoNum = parseFloat(produtoOriginal?.valor_investido) || 0;
      const custoAnuncioNum = parseFloat(produtoOriginal?.custo_anuncio) || 0;
      const custoFreteNum = parseFloat(produtoOriginal?.custo_frete) || 0;
      const custoReparoNum = parseFloat(produtoOriginal?.custo_reparo) || 0;

      const dadosVenda = {
        user_id: user.id,
        id_produto: produtoOriginal?.id || null,
        nome_produto: produtoOriginal?.nome || 'Venda Direta',
        plataforma,
        status_pagamento: recebido ? 'Concluído' : 'Pendente',
        conta_recebimento: contaRecebimento,
        termo_garantia: termoGarantia,
        valor_venda_real: valorVendaNum,
        valor_investido: valorInvestidoNum,
        custo_anuncio: custoAnuncioNum,
        custo_frete: custoFreteNum,
        custo_reparo: custoReparoNum,
        recebido: recebido,
        data_venda: dataVenda,
        data_recebimento: recebido ? dataRecebimento : 'Pendente'
      };

      const { error: errorVenda } = await supabase.from('vendas').insert([dadosVenda]);
      if (errorVenda) throw new Error(errorVenda.message);

      if (produtoOriginal && produtoOriginal.id) {
        const quantidadeAtual = parseInt(produtoOriginal.quantidade, 10) || 0;
        const novaQuantidade = quantidadeAtual > 0 ? quantidadeAtual - 1 : 0;

        const { error: updateError } = await supabase
          .from('produtos')
          .update({ 
            quantidade: novaQuantidade,
            status_envio: novaQuantidade === 0 ? "Esgotado" : (produtoOriginal.status_envio || "Em Estoque")
          })
          .eq('id', produtoOriginal.id);

        if (updateError) throw new Error(updateError.message);
      }

      Alert.alert('Sucesso', 'Venda registrada com centavos corrigidos!');
      navigation.navigate('Home', { screen: 'VendasTab' });

    } catch (e) {
      Alert.alert('Erro de Execução', e.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Text style={styles.headerTitle}>Registrar Saída de Estoque</Text>
        <Text style={styles.produtoDestaque}>📦 {produtoOriginal?.nome || 'Item Avulso (Venda Direta)'}</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Canal de Venda / Plataforma</Text>
          <View style={styles.pickerWrapper}>
            <Picker 
              selectedValue={plataforma} 
              onValueChange={(val) => setPlataforma(val)}
              mode="dropdown"
              dropdownIconColor="#1f2937"
              style={styles.pickerNativo}
            >
              <Picker.Item label="Mercado Livre" value="Mercado Livre" color="#1f2937" style={{ backgroundColor: '#fff' }} />
              <Picker.Item label="Shopee" value="Shopee" color="#1f2937" style={{ backgroundColor: '#fff' }} />
              <Picker.Item label="Particular / Presencial" value="Particular" color="#1f2937" style={{ backgroundColor: '#fff' }} />
            </Picker>
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>Valor Venda (R$)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={valorVendaReal} onChangeText={setValorVendaReal} placeholder="0.00" placeholderTextColor="#888888" />
          </View>

          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.label}>Data da Venda</Text>
            <TextInput style={styles.input} value={dataVenda} onChangeText={setDataVenda} placeholder="DD/MM/AAAA" placeholderTextColor="#888888" maxLength={10} keyboardType="numeric" />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Destino Financeiro (Conta)</Text>
          <View style={styles.pickerWrapper}>
            <Picker 
              selectedValue={contaRecebimento} 
              onValueChange={(val) => setContaRecebimento(val)}
              mode="dropdown"
              dropdownIconColor="#1f2937"
              style={styles.pickerNativo}
            >
              {contas.map(c => (
                <Picker.Item key={c.id} label={c.nome} value={c.nome} color="#1f2937" style={{ backgroundColor: '#fff' }} />
              ))}
              {contas.length === 0 && (
                <Picker.Item label="Nenhum canal financeiro ativo" value="" color="#1f2937" style={{ backgroundColor: '#fff' }} />
              )}
            </Picker>
          </View>
        </View>

        <TouchableOpacity style={[styles.checkboxCard, recebido && styles.checkboxCardAtivo]} onPress={() => setRecebido(!recebido)} activeOpacity={0.8}>
          <Checkbox value={recebido} onValueChange={setRecebido} color={recebido ? '#2e6330' : undefined} style={styles.checkboxReal} />
          <View style={styles.checkboxTextoAgrupado}>
            <Text style={[styles.checkboxTitle, recebido && { color: '#2e6330' }]}>Dinheiro Já Recebido</Text>
            <Text style={styles.checkboxSub}>Sinalize se o saldo já caiu e está líquido na conta</Text>
          </View>
        </TouchableOpacity>

        {recebido && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Data de Entrada do Dinheiro na Conta</Text>
            <TextInput style={[styles.input, styles.inputFocoVerde]} value={dataRecebimento} onChangeText={setDataRecebimento} placeholder="DD/MM/AAAA" placeholderTextColor="#888888" maxLength={10} keyboardType="numeric" />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Termo de Garantia / Observações</Text>
          <TextInput style={[styles.input, { height: 70 }]} multiline numberOfLines={3} value={termoGarantia} onChangeText={setTermoGarantia} placeholder="Ex: Garantia de 90 dias direto com o vendedor." placeholderTextColor="#888888" />
        </View>

        <TouchableOpacity style={styles.btnSalvar} onPress={executarVenda} disabled={salvando}>
          {salvando ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Concluir Lançamento</Text>}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#111827', letterSpacing: -0.5 },
  produtoDestaque: { fontSize: 15, fontWeight: '600', color: '#2e6330', backgroundColor: '#e2f0d9', padding: 12, borderRadius: 8, marginTop: 8, marginBottom: 20 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: '#4b5563', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, color: '#1f2937' },
  inputFocoVerde: { borderColor: '#2e6330', backgroundColor: '#f9fbf9' },
  row: { flexDirection: 'row', gap: 12 },
  pickerWrapper: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, overflow: 'hidden', justifyContent: 'center', height: 50 },
  pickerNativo: { width: '100%', color: '#1f2937', backgroundColor: '#ffffff' },
  checkboxCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 10, borderWidth: 1, borderColor: '#d1d5db', marginVertical: 10 },
  checkboxCardAtivo: { borderColor: '#2e6330', backgroundColor: '#f4faf4' },
  checkboxReal: { width: 20, height: 20 },
  checkboxTextoAgrupado: { marginLeft: 12, flex: 1 },
  checkboxTitle: { fontSize: 15, fontWeight: 'bold', color: '#374151' },
  checkboxSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  btnSalvar: { backgroundColor: '#2e6330', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 20, height: 54, justifyContent: 'center', elevation: 2 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});