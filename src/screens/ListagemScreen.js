import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, SafeAreaView, Alert } from 'react-native';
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

      // CORREÇÃO: Cálculo dinâmico do Dashboard Superior com os novos campos
      let totalCapital = 0;
      let totalUnidades = 0;

      result.forEach(prod => {
        const quantidade = parseInt(prod.quantidade) || 0;
        const investidoUnitario = parseFloat(prod.valor_investido) || 0;
        const reparoUnitario = parseFloat(prod.custo_reparo) || 0;

        // O capital investido considera o custo de aquisição + reparos do estoque atual
        totalCapital += (investidoUnitario + reparoUnitario) * quantidade;
        totalUnidades += quantidade;
      });

      setTotais({ capital: totalCapital, unidades: totalUnidades });
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
  };

  useEffect(() => {
    if (isFocused) carregarDados();
  }, [isFocused]);

  const excluirProduto = (id, nome) => {
    Alert.alert("Excluir Produto", `Deseja realmente remover "${nome}" do estoque?`, [
      { text: "Cancelar", style: "cancel" },
      { 
        text: "Excluir", 
        style: "destructive", 
        onPress: () => {
          database.runSync('DELETE FROM produtos WHERE id = ?', [id]);
          carregarDados();
        } 
      }
    ]);
  };

  const renderCardProduto = ({ item }) => {
    const custosExtras = (parseFloat(item.custo_anuncio) || 0) + (parseFloat(item.custo_frete) || 0) + (parseFloat(item.custo_reparo) || 0);
    const lucroLiquido = (parseFloat(item.valor_venda) || 0) - (parseFloat(item.valor_investido) || 0) - custosExtras;
    const quantidade = parseInt(item.quantidade) || 0;

    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => navigation.navigate('Cadastro', { produto: item })}
        onLongPress={() => excluirProduto(item.id, item.nome)}
        activeOpacity={0.7}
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
            <Text style={styles.localVenda}>{item.local_venda || 'Não especificado'} {item.origem_fornecedor ? `• ${item.origem_fornecedor}` : ''}</Text>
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
            <Text style={styles.labelSub}>Investimento Unitário</Text>
            <Text style={styles.valSub}>{formatarMoeda(parseFloat(item.valor_investido) + (parseFloat(item.custo_reparo) || 0))}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.labelSub}>Preço Venda</Text>
            <Text style={styles.valSub}>{formatarMoeda(parseFloat(item.valor_venda))}</Text>
          </View>
        </View>

        <View style={styles.lucroContainer}>
          <Text style={styles.labelLucro}>LUCRO LÍQUIDO UNITÁRIO ESTIMADO</Text>
          <Text style={styles.valLucro}>{formatarMoeda(lucroLiquido)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header Dashboard Corrigido */}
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

        {/* Lista de Produtos */}
        <FlatList
          data={produtos}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderCardProduto}
          contentContainerStyle={{ paddingBottom: 90 }} // Espaço extra para não cobrir o último card
          showsVerticalScrollIndicator={false}
        />

        {/* Botão Flutuante (FAB) reposicionado com margem de segurança */}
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
  dashCard: { backgroundColor: '#fff', width: '48%', padding: 15, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
  dashLabel: { fontSize: 10, color: '#7c7c7c', fontWeight: 'bold', marginBottom: 5 },
  dashValue: { fontSize: 16, fontWeight: 'bold', color: '#2e6330' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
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
  fab: { position: 'absolute', bottom: 30, right: 20, backgroundColor: '#2e6330', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  fabText: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -2 }
});