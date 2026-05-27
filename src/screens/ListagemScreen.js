import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, Alert, ActivityIndicator, SafeAreaView } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';

export default function ListagemScreen() {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  // Recarrega a lista automaticamente sempre que o usuário entra ou volta para esta tela
  useEffect(() => {
    if (isFocused) {
      buscarProdutosDoEstoque();
    }
  }, [isFocused]);

  const buscarProdutosDoEstoque = async () => {
    try {
      setCarregando(true);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return;
      
      // Puxa todos os produtos do usuário, ordenando pelos mais recentes primeiro
      const { data, error } = await supabase
        .from('produtos')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProdutos(data || []);
    } catch (e) {
      Alert.alert('Erro ao carregar estoque', e.message);
    } finally {
      setCarregando(false);
    }
  };

  // Função para deletar MANUALMENTE um produto caso o usuário deseje limpar a linha
  const confirmarExclusaoManual = (id, urlImagem) => {
    Alert.alert('Excluir Produto', 'Tem certeza de que deseja apagar este item permanentemente do seu estoque?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
          try {
            const { error } = await supabase.from('produtos').delete().eq('id', id);
            if (error) throw error;
            
            // Se o produto tinha uma imagem hospedada no Storage do Supabase, remove o arquivo físico
            if (urlImagem && !urlImagem.startsWith('http')) {
              const nomeArquivo = urlImagem.split('/').pop();
              await supabase.storage.from('produtos').remove([nomeArquivo]);
            }
            buscarProdutosDoEstoque();
          } catch (e) {
            Alert.alert('Erro ao deletar', e.message);
          }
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
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <FlatList
          data={produtos}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum produto em estoque.</Text>}
          renderItem={({ item }) => {
            const qtdNum = parseInt(item.quantidade, 10) || 0;
            const isEsgotado = qtdNum <= 0;

            return (
              <View style={styles.itemCard}>
                {/* Miniatura do Produto */}
                {item.imagem ? (
                  <Image source={{ uri: item.imagem }} style={styles.foto} />
                ) : (
                  <View style={[styles.foto, styles.semFoto]}>
                    <Text style={{ fontSize: 24 }}>📦</Text>
                  </View>
                )}

                {/* Bloco de Informações Literárias */}
                <View style={styles.info}>
                  <Text style={styles.nome} numberOfLines={1}>{item.nome}</Text>
                  
                  {/* Regra de Negócio Corrigida: Exibição condicional para itens zerados */}
                  <Text style={styles.qtd}>
                    {isEsgotado ? (
                      <Text style={styles.tagEsgotado}>🚫 ESGOTADO</Text>
                    ) : (
                      `Qtd: ${qtdNum}`
                    )}
                    {`  |  `}
                    <Text style={[styles.status, isEsgotado && { color: '#9ca3af' }]}>
                      {item.status_envio}
                    </Text>
                  </Text>
                  
                  <Text style={styles.preco}>R$ {parseFloat(item.valor_venda).toFixed(2)}</Text>
                </View>

                {/* Grade Lateral de Ações Coesas */}
                <View style={styles.acoes}>
                  {/* Botão de Venda rápida - Desativado visualmente se estiver esgotado */}
                  <TouchableOpacity 
                    onPress={() => !isEsgotado && navigation.navigate('FormVenda', { produto: item })} 
                    style={[styles.btnAction, styles.btnVender, isEsgotado && styles.btnDesativado]}
                    disabled={isEsgotado}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.btnIcon}>💰</Text>
                  </TouchableOpacity>

                  {/* Botão de Edição de Dados */}
                  <TouchableOpacity 
                    onPress={() => navigation.navigate('Cadastro', { produto: item })} 
                    style={[styles.btnAction, styles.btnEditar]}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.btnIcon}>✏️</Text>
                  </TouchableOpacity>

                  {/* Botão de Exclusão Física no Banco */}
                  <TouchableOpacity 
                    onPress={() => confirmarExclusaoManual(item.id, item.imagem)} 
                    style={[styles.btnAction, styles.btnDeletar]}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.btnIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1, paddingHorizontal: 15, paddingTop: 10 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f5f7' },
  empty: { textAlign: 'center', marginTop: 40, color: '#6b7280', fontSize: 16, fontWeight: '500' },
  
  // Estrutura do Item Card (Premium Clean View)
  itemCard: { backgroundColor: '#fff', padding: 12, borderRadius: 12, flexDirection: 'row', marginBottom: 12, alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 1 },
  foto: { width: 75, height: 75, borderRadius: 8, marginRight: 14 },
  semFoto: { backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  info: { flex: 1, justifyContent: 'center' },
  nome: { fontSize: 16, fontWeight: 'bold', color: '#1f2937', marginBottom: 3 },
  qtd: { fontSize: 13, color: '#4b5563', fontWeight: '500' },
  tagEsgotado: { color: '#dc2626', fontWeight: '700', fontSize: 12 },
  status: { color: '#2e6330', fontWeight: '700', fontSize: 12 },
  preco: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 4 },
  
  // Bloco de Ações
  acoes: { flexDirection: 'row', gap: 6, marginLeft: 8 },
  btnAction: { paddingHorizontal: 10, paddingVertical: 12, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnVender: { backgroundColor: '#e2f0d9' },
  btnEditar: { backgroundColor: '#eef3fe' },
  btnDeletar: { backgroundColor: '#fdeeed' },
  btnDesativado: { backgroundColor: '#f3f4f6', opacity: 0.4 },
  btnIcon: { fontSize: 15 }
});