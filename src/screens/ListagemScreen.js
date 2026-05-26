import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { database } from '../services/database';
import { formatarMoeda } from '../utils/utils';

export default function ListagemScreen({ navigation }) {
  const [produtos, setProdutos] = useState([]);
  const [totais, setTotais] = useState({ capital: 0, unidades: 0 });
  const isFocused = useIsFocused();

  const carregarDados = () => {
    try {
      const result = database.getAllSync('SELECT * FROM produtos');
      setProdutos(result);

      let totalCapital = 0;
      let totalUnidades = 0;

      result.forEach(prod => {
        const qty = parseInt(prod.quantidade) || 0;
        totalCapital += ((parseFloat(prod.valor_investido) || 0) + (parseFloat(prod.custo_reparo) || 0)) * qty;
        totalUnidades += qty;
      });

      setTotais({ capital: totalCapital, unidades: totalUnidades });
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => { if (isFocused) carregarDados(); }, [isFocused]);

  // FUNÇÃO QUE REGISTRA A VENDA E BAIXA O ESTOQUE
  const registrarVendaInstantanea = (produto) => {
    if (produto.quantidade <= 0) {
      Alert.alert("Sem Estoque", "Não é possível vender um produto sem unidades disponíveis.");
      return;
    }

    Alert.alert(
      "Confirmar Venda", 
      `Deseja registrar a venda de 1 un de "${produto.nome}" por ${formatarMoeda(produto.valor_venda)}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Confirmar", 
          onPress: () => {
            try {
              // 1. Reduz 1 unidade do estoque no banco
              const novaQtd = produto.quantidade - 1;
              database.runSync('UPDATE produtos SET quantidade = ? WHERE id = ?', [novaQtd, produto.id]);

              // 2. Obtém a data formatada de hoje (DD/MM/AAAA)
              const hoje = new Date();
              const dataFormatada = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;

              // 3. Insere a venda como Pendente na tabela de vendas
              database.runSync(
                `INSERT INTO vendas (id_produto, plataforma, status_pagamento, conta_recebimento, termo_garantia, data_venda, valor_venda_real) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                  produto.id, 
                  produto.local_venda || 'Mercado Livre', 
                  'Pagamento Pendente', 
                  'Mercado Pago — Henrique Venâncio dos Santos', 
                  '', 
                  dataFormatada, 
                  produto.valor_venda
                ]
              );

              Alert.alert("Sucesso!", "Venda registrada. Verifique a aba de Vendas.", [
                { text: "OK", onPress: () => carregarDados() }
              ]);

            } catch (error) {
              console.error(error);
              Alert.alert("Erro", "Não foi possível processar a venda.");
            }
          }
        }
      ]
    );
  };

  const renderCardProduto = ({ item }) => {
    const custosExtras = (parseFloat(item.custo_anuncio) || 0) + (parseFloat(item.custo_frete) || 0) + (parseFloat(item.custo_reparo) || 0);
    const lucroLiquido = (parseFloat(item.valor_venda) || 0) - (parseFloat(item.valor_investido) || 0) - custosExtras;
    const quantidade = parseInt(item.quantidade) || 0;

    return (
      <View style={styles.card}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('Cadastro', { produto: item })}
          activeOpacity={0.7}
          style={styles.cardToque}
        >
          <View style={styles.cardHeader}>
            {item.imagem ? (
              <Image source={{ uri: item.imagem }} style={styles.productImg} />
            ) : (
              <View style={[styles.productImg, { backgroundColor: '#e9ecef', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ fontSize: 10, color: '#6c757d', fontWeight: 'bold' }}>S/ FOTO</Text>
              </View>
            )}
            
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.productName}>{item.nome}</Text>
              <Text style={styles.localVenda}>{item.local_venda || 'Mercado Livre'} {item.origem_fornecedor ? `• ${item.origem_fornecedor}` : ''}</Text>
              <View style={styles.badgeRow}>
                <Text style={[styles.badgeStatus, item.a_caminho === 1 ? styles.badgeAmarelo : styles.badgeVerde]}>
                  {item.a_caminho === 1 ? "A Caminho" : "Em Estoque"}
                </Text>
              </View>
            </View>
            <Text style={[styles.badgeEstoque, quantidade === 0 && styles.badgeSemEstoque]}>
              {quantidade > 0 ? `${quantidade} UN` : 'SEM ESTOQUE'}
            </Text>
          </View>

          <View style={styles.valoresRow}>
            <View>
              <Text style={styles.labelSub}>Custo + Reparo</Text>
              <Text style={styles.valSub}>{formatarMoeda(parseFloat(item.valor_investido) + (parseFloat(item.custo_reparo) || 0))}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.labelSub}>Preço Sugerido</Text>
              <Text style={styles.valSub}>{formatarMoeda(parseFloat(item.valor_venda))}</Text>
            </View>
          </View>

          <View style={styles.lucroContainer}>
            <Text style={styles.labelLucro}>LUCRO LÍQUIDO UNITÁRIO</Text>
            <Text style={styles.valLucro}>{formatarMoeda(lucroLiquido)}</Text>
          </View>
        </TouchableOpacity>

        {/* BOTÃO ADICIONADO: Registrar Venda Operacional */}
        {quantidade > 0 && (
          <TouchableOpacity style={styles.btnVender} onPress={() => registrarVendaInstantanea(item)}>
            <Text style={styles.btnVenderText}>💰 Registrar Venda Deste Item</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.dashRow}>
          <View style={styles.dashCard}>
            <Text style={styles.dashLabel}>CAPITAL EM ESTOQUE</Text>
            <Text style={styles.dashValue}>{formatarMoeda(totais.capital)}</Text>
          </View>
          <View style={styles.dashCard}>
            <Text style={styles.dashLabel}>UNIDADES TOTAIS</Text>
            <Text style={styles.dashValue}>{totais.unidades} un</Text>
          </View>
        </View>

        <FlatList
          data={produtos}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderCardProduto}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />

        <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('Cadastro')}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1, paddingHorizontal: 15 },
  dashRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, marginTop: 10 },
  dashCard: { backgroundColor: '#fff', width: '48%', padding: 15, borderRadius: 12, elevation: 1 },
  dashLabel: { fontSize: 10, color: '#7c7c7c', fontWeight: 'bold', marginBottom: 5 },
  dashValue: { fontSize: 16, fontWeight: 'bold', color: '#2e6330' },
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 15, elevation: 2, overflow: 'hidden' },
  cardToque: { padding: 15 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  productImg: { width: 55, height: 55, borderRadius: 8 },
  productName: { fontSize: 15, fontWeight: 'bold', color: '#1a1a1a' },
  localVenda: { fontSize: 12, color: '#666', marginTop: 2 },
  badgeRow: { flexDirection: 'row', marginTop: 4 },
  badgeStatus: { fontSize: 10, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, fontWeight: 'bold' },
  badgeVerde: { backgroundColor: '#e2f0d9', color: '#38761d' },
  badgeAmarelo: { backgroundColor: '#fff3cd', color: '#856404' },
  badgeEstoque: { fontWeight: 'bold', color: '#2e6330', fontSize: 12, backgroundColor: '#e2f0d9', paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6 },
  badgeSemEstoque: { backgroundColor: '#fce8e6', color: '#cc0000' },
  valoresRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, borderTopWidth: 1, borderColor: '#f1f1f1', paddingTop: 10 },
  labelSub: { fontSize: 11, color: '#999' },
  valSub: { fontSize: 13, fontWeight: 'bold', color: '#333' },
  lucroContainer: { marginTop: 10, backgroundColor: '#f9fff9', padding: 8, borderRadius: 6, borderWidth: 1, borderColor: '#e2f0d9' },
  labelLucro: { fontSize: 9, color: '#38761d', fontWeight: 'bold' },
  valLucro: { fontSize: 14, fontWeight: 'bold', color: '#38761d', marginTop: 2 },
  
  // Estilo do Botão de registrar Venda dentro do Card
  btnVender: { backgroundColor: '#2e6330', padding: 10, alignItems: 'center', borderTopWidth: 1, borderColor: '#e2f0d9' },
  btnVenderText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  
  fab: { position: 'absolute', bottom: 20, right: 15, backgroundColor: '#2e6330', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 5 }
});