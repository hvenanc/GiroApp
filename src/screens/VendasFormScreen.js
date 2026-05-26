import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { database } from '../services/database';
import { formatarMoeda } from '../utils/utils';

export default function VendaFormScreen({ navigation, route }) {
  const vendaParaEditar = route.params?.venda;
  const produtoSelecionado = route.params?.produto; // Caso venha direto da tela de estoque
  const isFocused = useIsFocused();

  // Estados dos inputs do formulário de venda
  const [plataforma, setPlataforma] = useState('Mercado Livre');
  const [statusPagamento, setStatusPagamento] = useState('Pagamento Pendente');
  const [contaRecebimento, setContaRecebimento] = useState('');
  const [termoGarantia, setTermoGarantia] = useState('');
  const [valorVendaReal, setValorVendaReal] = useState('');
  const [dataVenda, setDataVenda] = useState('');

  // Lista dinâmica de contas de recebimento carregada do banco
  const [listaContas, setListaContas] = useState([]);

  // Função que busca as contas ativas do banco de dados
  const carregarContasDeRecebimento = () => {
    try {
      const contasDoBanco = database.getAllSync('SELECT nome FROM contas_recebimento ORDER BY nome ASC');
      setListaContas(contasDoBanco);
      
      // Define a primeira conta como padrão se for uma nova venda
      if (!vendaParaEditar && contasDoBanco.length > 0 && !contaRecebimento) {
        setContaRecebimento(contasDoBanco[0].nome);
      }
    } catch (error) {
      console.error("Erro ao carregar contas no formulário:", error);
    }
  };

  useEffect(() => {
    if (isFocused) carregarContasDeRecebimento();
  }, [isFocused]);

  // Carrega os dados se for o modo de Edição de Venda
  useEffect(() => {
    if (vendaParaEditar) {
      setPlataforma(vendaParaEditar.plataforma || 'Mercado Livre');
      setStatusPagamento(vendaParaEditar.status_pagamento || 'Pagamento Pendente');
      setContaRecebimento(vendaParaEditar.conta_recebimento || '');
      setTermoGarantia(vendaParaEditar.termo_garantia || '');
      setValorVendaReal(vendaParaEditar.valor_venda_real?.toString() || '');
      setDataVenda(vendaParaEditar.data_venda || '');
    } else if (produtoSelecionado) {
      // Se estiver criando a partir de um produto pré-selecionado, puxa o valor sugerido dele
      setValorVendaReal(produtoSelecionado.valor_venda?.toString() || '');
      
      const hoje = new Date();
      const dataFormatada = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
      setDataVenda(dataFormatada);
    }
  }, [vendaParaEditar, produtoSelecionado]);

  const salvarVenda = () => {
    if (!valorVendaReal || !dataVenda || !contaRecebimento) {
      Alert.alert("Campos obrigatórios", "Por favor, defina o Valor da Venda, a Data e a Conta de Recebimento.");
      return;
    }

    const idProduto = vendaParaEditar ? vendaParaEditar.id_produto : produtoSelecionado?.id;

    if (!idProduto) {
      Alert.alert("Erro", "Produto de origem não identificado.");
      return;
    }

    const params = [
      idProduto,
      plataforma,
      statusPagamento,
      contaRecebimento,
      termoGarantia,
      dataVenda,
      parseFloat(valorVendaReal) || 0
    ];

    try {
      if (vendaParaEditar) {
        database.runSync(
          `UPDATE vendas SET id_produto=?, plataforma=?, status_pagamento=?, 
           conta_recebimento=?, termo_garantia=?, data_venda=?, valor_venda_real=? 
           WHERE id = ?`,
          [...params, vendaParaEditar.id]
        );
      } else {
        database.runSync(
          `INSERT INTO vendas (id_produto, plataforma, status_pagamento, conta_recebimento, termo_garantia, data_venda, valor_venda_real) 
           VALUES (?,?,?,?,?,?,?)`,
          params
        );
        
        // Se for uma nova venda por este formulário completo, dá baixa de 1 unidade no estoque do produto
        if (produtoSelecionado) {
          const novaQtd = Math.max(0, (produtoSelecionado.quantidade || 1) - 1);
          database.runSync('UPDATE produtos SET quantidade = ? WHERE id = ?', [novaQtd, produtoSelecionado.id]);
        }
      }

      Alert.alert("Sucesso", "Dados da venda atualizados com sucesso!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert("Erro", "Falha ao gravar os dados da venda no banco.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.infoTop}>
          Produto: {vendaParaEditar ? vendaParaEditar.nome_produto : produtoSelecionado?.nome}
        </Text>

        {/* Valor de Venda Realizado */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Valor Real de Venda (R$)</Text>
          <TextInput 
            style={styles.inputField} 
            keyboardType="numeric" 
            placeholder="0.00" 
            value={valorVendaReal} 
            onChangeText={setValorVendaReal} 
          />
        </View>

        {/* Data do Evento */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Data da Venda (DD/MM/AAAA)</Text>
          <TextInput 
            style={styles.inputField} 
            placeholder="Ex: 25/05/2026" 
            value={dataVenda} 
            onChangeText={setDataVenda} 
          />
        </View>

        {/* Plataforma Utilizada */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Plataforma / Canal</Text>
          <View style={styles.pickerBorder}>
            <Picker selectedValue={plataforma} onValueChange={(item) => setPlataforma(item)}>
              <Picker.Item label="Mercado Livre" value="Mercado Livre" />
              <Picker.Item label="Shopee" value="Shopee" />
              <Picker.Item label="Instagram / Direto" value="Instagram / Direto" />
              <Picker.Item label="Loja Física" value="Loja Física" />
            </Picker>
          </View>
        </View>

        {/* Situação Financeira */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Situação do Pagamento</Text>
          <View style={styles.pickerBorder}>
            <Picker selectedValue={statusPagamento} onValueChange={(item) => setStatusPagamento(item)}>
              <Picker.Item label="🕒 Pagamento Pendente" value="Pagamento Pendente" />
              <Picker.Item label="✓ Recebido / Pago" value="Recebido" />
            </Picker>
          </View>
        </View>

        {/* SELETOR ALTERADO: Contas Financeiras Dinâmicas */}
        <View style={styles.inputGroup}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
            <Text style={[styles.label, { marginBottom: 0 }]}>Conta de Recebimento</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Contas')}>
              <Text style={styles.btnConfigText}>+ Ajustar Contas</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pickerBorder}>
            <Picker selectedValue={contaRecebimento} onValueChange={(item) => setContaRecebimento(item)}>
              {listaContas.map((cta, idx) => (
                <Picker.Item key={idx} label={cta.nome} value={cta.nome} />
              ))}
            </Picker>
          </View>
        </View>

        {/* Observações / Termos de Garantia */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Observações / Termos de Garantia</Text>
          <TextInput 
            style={[styles.inputField, styles.textArea]} 
            multiline 
            numberOfLines={4} 
            placeholder="Ex: Aparelho vendido com 3 meses de garantia de tela. Acompanha cabo original." 
            value={termoGarantia} 
            onChangeText={setTermoGarantia} 
          />
        </View>

        {/* Ação de confirmação */}
        <TouchableOpacity style={styles.btnSalvar} onPress={salvarVenda}>
          <Text style={styles.btnSalvarText}>Confirmar e Gravar Venda</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 20, paddingBottom: 40 },
  infoTop: { fontSize: 15, fontWeight: 'bold', color: '#2e6330', backgroundColor: '#e2f0d9', padding: 12, borderRadius: 8, marginBottom: 20 },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 },
  inputField: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111', backgroundColor: '#fff' },
  pickerBorder: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden' },
  btnConfigText: { color: '#0056b3', fontSize: 12, fontWeight: 'bold' },
  textArea: { height: 90, textAlignVertical: 'top' },
  btnSalvar: { backgroundColor: '#2e6330', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, elevation: 1 },
  btnSalvarText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});