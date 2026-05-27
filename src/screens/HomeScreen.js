import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, StatusBar } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';

export default function HomeScreen() {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  
  const [carregando, setCarregando] = useState(true);
  const [usuarioEmail, setUsuarioEmail] = useState('');
  const [valorTotalEstoque, setValorTotalEstoque] = useState(0);
  
  const [dadosFinanceiros, setDadosFinanceiros] = useState({
    faturamentoDia: 0,
    lucroDia: 0,
    faturamentoMes: 0,
    lucroMes: 0,
    faturamentoAno: 0,
    lucroAno: 0,
  });

  useEffect(() => {
    if (isFocused) {
      carregarPainelCompleto();
    }
  }, [isFocused]);

  const carregarPainelCompleto = async () => {
    try {
      setCarregando(true);
      
      // 1. Obter usuário logado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return;
      setUsuarioEmail(user.email);

      // =========================================================
      // NOVA LÓGICA: CONTABILIZAR O VALOR DO ESTOQUE ATUAL
      // =========================================================
      const { data: produtos, error: prodError } = await supabase
        .from('produtos')
        .select('quantidade, valor_investido')
        .eq('user_id', user.id);

      if (prodError) throw prodError;

      let acumuladoEstoque = 0;
      if (produtos) {
        produtos.forEach(p => {
          const qtd = parseInt(p.quantidade, 10) || 0;
          const custo = parseFloat(p.valor_investido) || 0;
          
          // Só contabiliza se houver itens físicos em estoque
          if (qtd > 0) {
            acumuladoEstoque += (qtd * custo);
          }
        });
      }
      setValorTotalEstoque(acumuladoEstoque);

      // =========================================================
      // METRICAS DE VENDAS HISTÓRICAS (MANTIDAS)
      // =========================================================
      const { data: vendas, error: dbError } = await supabase
        .from('vendas')
        .select('*')
        .eq('user_id', user.id);

      if (dbError) throw dbError;

      const hoje = new Date();
      const diaAtual = String(hoje.getDate()).padStart(2, '0');
      const mesAtual = String(hoje.getMonth() + 1).padStart(2, '0');
      const anoAtual = String(hoje.getFullYear());

      let fatDia = 0, lucDia = 0;
      let fatMes = 0, lucMes = 0;
      let fatAno = 0, lucAno = 0;

      if (vendas) {
        vendas.forEach(v => {
          const partesData = v.data_venda ? v.data_venda.split('/') : [];
          if (partesData.length !== 3) return;

          const diaVenda = partesData[0];
          const mesVenda = partesData[1];
          const anoVenda = partesData[2];

          const valorVendaReal = parseFloat(v.valor_venda_real) || 0;
          const custosAgregados = (parseFloat(v.valor_investido) || 0) + 
                                  (parseFloat(v.custo_anuncio) || 0) + 
                                  (parseFloat(v.custo_frete) || 0) + 
                                  (parseFloat(v.custo_reparo) || 0);
          const lucroVenda = valorVendaReal - custosAgregados;

          if (anoVenda === anoAtual) {
            fatAno += valorVendaReal;
            lucAno += lucroVenda;

            if (mesVenda === mesAtual) {
              fatMes += valorVendaReal;
              lucMes += lucroVenda;

              if (diaVenda === diaAtual) {
                fatDia += valorVendaReal;
                lucDia += lucroVenda;
              }
            }
          }
        });
      }

      setDadosFinanceiros({
        faturamentoDia: fatDia,
        lucroDia: lucDia,
        faturamentoMes: fatMes,
        lucroMes: lucMes,
        faturamentoAno: fatAno,
        lucroAno: lucAno,
      });

    } catch (e) {
      console.error("Erro no painel:", e.message);
    } finally {
      setCarregando(false);
    }
  };

  if (carregando) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2e6330" />
        <Text style={styles.loadingText}>Atualizando balanço do estoque...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f4f5f7" />
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View>
            <Text style={styles.saudacao}>Dashboard GiroPro</Text>
            <Text style={styles.subtile} numberOfLines={1}>{usuarioEmail}</Text>
          </View>
        </View>

        {/* CARD DESTACADO: VALOR DO ESTOQUE */}
        <View style={styles.cardEstoqueDestaque}>
          <Text style={styles.cardEstoqueLabel}>📦 Patrimônio em Estoque (Preço de Custo)</Text>
          <Text style={styles.cardEstoqueValor}>R$ {valorTotalEstoque.toFixed(2).replace('.', ',')}</Text>
          <Text style={styles.cardEstoqueSub}>Total investido parado em mercadorias ativas</Text>
        </View>

        {/* Grids Financeiros de Vendas */}
        <View style={styles.grid}>
          
          <View style={styles.secaoTituloContainer}>
            <Text style={styles.secaoTituloText}>🗓️ Resultado de Hoje</Text>
          </View>
          <View style={styles.rowCards}>
            <View style={[styles.cardMetrica, { borderBottomColor: '#2e6330' }]}>
              <Text style={styles.cardLabel}>Faturamento</Text>
              <Text style={styles.cardValor}>R$ {dadosFinanceiros.faturamentoDia.toFixed(2).replace('.', ',')}</Text>
            </View>
            <View style={[styles.cardMetrica, { borderBottomColor: '#137333' }]}>
              <Text style={styles.cardLabel}>Lucro Líquido</Text>
              <Text style={[styles.cardValor, { color: '#137333' }]}>R$ {dadosFinanceiros.lucroDia.toFixed(2).replace('.', ',')}</Text>
            </View>
          </View>

          <View style={[styles.secaoTituloContainer, { marginTop: 14 }]}>
            <Text style={styles.secaoTituloText}>📅 Balanço Mensal</Text>
          </View>
          <View style={styles.rowCards}>
            <View style={[styles.cardMetrica, { borderBottomColor: '#0056b3' }]}>
              <Text style={styles.cardLabel}>Faturamento</Text>
              <Text style={styles.cardValor}>R$ {dadosFinanceiros.faturamentoMes.toFixed(2).replace('.', ',')}</Text>
            </View>
            <View style={[styles.cardMetrica, { borderBottomColor: '#0056b3' }]}>
              <Text style={styles.cardLabel}>Lucro Líquido</Text>
              <Text style={[styles.cardValor, { color: '#137333' }]}>R$ {dadosFinanceiros.lucroMes.toFixed(2).replace('.', ',')}</Text>
            </View>
          </View>

          <View style={[styles.secaoTituloContainer, { marginTop: 14 }]}>
            <Text style={styles.secaoTituloText}>📈 Histórico do Ano</Text>
          </View>
          <View style={styles.rowCards}>
            <View style={[styles.cardMetrica, { borderBottomColor: '#ff9900' }]}>
              <Text style={styles.cardLabel}>Faturamento</Text>
              <Text style={styles.cardValor}>R$ {dadosFinanceiros.faturamentoAno.toFixed(2).replace('.', ',')}</Text>
            </View>
            <View style={[styles.cardMetrica, { borderBottomColor: '#cc7a00' }]}>
              <Text style={styles.cardLabel}>Lucro Líquido</Text>
              <Text style={[styles.cardValor, { color: '#cc7a00' }]}>R$ {dadosFinanceiros.lucroAno.toFixed(2).replace('.', ',')}</Text>
            </View>
          </View>

        </View>

        {/* Botões de Atalho */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.btnAcao} onPress={() => navigation.navigate('Cadastro')}>
            <Text style={styles.btnAcaoText}>+ Inserir Novo Produto</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.btnSair} onPress={async () => await supabase.auth.signOut()}>
            <Text style={styles.btnSairText}>Desconectar Conta</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f5f7' },
  loadingText: { marginTop: 10, fontWeight: '600', color: '#4b5563' },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  saudacao: { fontSize: 24, fontWeight: 'bold', color: '#111827', letterSpacing: -0.5 },
  subtile: { fontSize: 13, marginTop: 2, color: '#6b7280', maxWidth: 250 },
  
  // DESIGN DO NOVO COMPONENTE DE DESTAQUE DO ESTOQUE
  cardEstoqueDestaque: { backgroundColor: '#2e6330', padding: 20, borderRadius: 14, marginBottom: 25, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3 },
  cardEstoqueLabel: { color: '#e2f0d9', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  cardEstoqueValor: { color: '#ffffff', fontSize: 28, fontWeight: '800', marginTop: 6 },
  cardEstoqueSub: { color: '#a3cfa5', fontSize: 12, marginTop: 4, fontWeight: '500' },
  
  grid: { gap: 12 },
  secaoTituloContainer: { paddingLeft: 2, marginBottom: 4 },
  secaoTituloText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, color: '#6b7280' },
  rowCards: { flexDirection: 'row', gap: 12 },
  
  cardMetrica: { flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 12, borderBottomWidth: 4, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
  cardLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.2, color: '#6b7280' },
  cardValor: { fontSize: 16, fontWeight: 'bold', marginTop: 5, color: '#111827' },
  
  actionsContainer: { marginTop: 30, gap: 12 },
  btnAcao: { backgroundColor: '#2e6330', padding: 16, borderRadius: 10, alignItems: 'center', elevation: 1 },
  btnAcaoText: { color: '#ffffff', fontWeight: 'bold', fontSize: 16 },
  btnSair: { backgroundColor: '#fff', padding: 14, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  btnSairText: { fontWeight: '700', fontSize: 14, color: '#dc2626' }
});