import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, SafeAreaView } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { database } from '../services/database';
import { formatarMoeda } from '../utils/utils';

export default function HomeScreen({ navigation, route }) {
  const [resumo, setResumo] = useState({ estoque: 0, lucro: 0 });
  const isFocused = useIsFocused();
  const { efetuarLogout } = route.params;

  useEffect(() => {
    if (isFocused) {
      try {
        // Busca quantidade total de itens no estoque
        const prodResult = database.getAllSync('SELECT SUM(quantidade) as total FROM produtos')[0];
        
        // Busca lucro total das vendas realizadas e recebidas
        const vendasResult = database.getAllSync(`
          SELECT SUM(v.valor_venda_real - (p.valor_investido + p.custo_anuncio + p.custo_frete + p.custo_reparo)) as lucro
          FROM vendas v
          JOIN produtos p ON v.id_produto = p.id
          WHERE v.status_pagamento = 'Recebido'
        `)[0];

        setResumo({
          estoque: prodResult.total || 0,
          lucro: vendasResult.lucro || 0
        });
      } catch (e) {
        console.error(e);
      }
    }
  }, [isFocused]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f4f5f7' }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Boas-vindas e Logout */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeText}>Olá, Henrique 👋</Text>
            <Text style={styles.dateText}>Painel de Controle GiroPro</Text>
          </View>
          <TouchableOpacity style={styles.btnLogout} onPress={efetuarLogout}>
            <Text style={styles.btnLogoutText}>Sair</Text>
          </TouchableOpacity>
        </View>

        {/* Mini Dashboard de Desempenho */}
        <View style={styles.dashBox}>
          <View style={styles.dashItem}>
            <Text style={styles.dashLabel}>ITENS EM ESTOQUE</Text>
            <Text style={styles.dashValue}>{resumo.estoque} un</Text>
          </View>
          <View style={[styles.dashItem, { borderLeftWidth: 1, borderColor: '#e2f0d9' }]}>
            <Text style={styles.dashLabel}>LUCRO REALIZADO</Text>
            <Text style={[styles.dashValue, { color: '#38761d' }]}>{formatarMoeda(resumo.lucro)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Atalhos Operacionais</Text>

        {/* Grid de Atalhos Rápidos */}
        <View style={styles.gridContainer}>
          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('ProdutosTab')}>
            <Text style={styles.gridIcon}>📦</Text>
            <Text style={styles.gridTitle}>Ver Estoque</Text>
            <Text style={styles.gridDesc}>Listar e filtrar itens</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('Cadastro')}>
            <Text style={styles.gridIcon}>➕</Text>
            <Text style={styles.gridTitle}>Novo Produto</Text>
            <Text style={styles.gridDesc}>Adicionar mercadoria</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('VendasTab')}>
            <Text style={styles.gridIcon}>💰</Text>
            <Text style={styles.gridTitle}>Vendas</Text>
            <Text style={styles.gridDesc}>Histórico de caixa</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('PixTab')}>
            <Text style={styles.gridIcon}>⚡</Text>
            <Text style={styles.gridTitle}>Cobrar Pix</Text>
            <Text style={styles.gridDesc}>Gerar Copia e Cola</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('FornecedoresTab')}>
            <Text style={styles.gridIcon}>🏢</Text>
            <Text style={styles.gridTitle}>Fornecedores</Text>
            <Text style={styles.gridDesc}>Gerenciar parceiros</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridCard} onPress={() => navigation.navigate('ContasTab')}>
            <Text style={styles.gridIcon}>💳</Text>
            <Text style={styles.gridTitle}>Canais/Contas</Text>
            <Text style={styles.gridDesc}>Contas bancárias</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  welcomeText: { fontSize: 22, fontWeight: 'bold', color: '#111' },
  dateText: { fontSize: 13, color: '#666', marginTop: 2 },
  btnLogout: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#dc3545' },
  btnLogoutText: { color: '#dc3545', fontSize: 12, fontWeight: 'bold' },
  dashBox: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 15, elevation: 1, marginBottom: 25 },
  dashItem: { flex: 1, alignItems: 'center' },
  dashLabel: { fontSize: 10, fontWeight: 'bold', color: '#888', marginBottom: 4 },
  dashValue: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#2e6330', marginBottom: 15 },
  gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridCard: { backgroundColor: '#fff', width: '48%', padding: 16, borderRadius: 12, marginBottom: 15, elevation: 1, borderBottomWidth: 3, borderBottomColor: '#e2f0d9' },
  gridIcon: { fontSize: 24, marginBottom: 8 },
  gridTitle: { fontSize: 14, fontWeight: 'bold', color: '#1a1a1a' },
  gridDesc: { fontSize: 11, color: '#777', marginTop: 3 }
});