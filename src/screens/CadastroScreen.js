import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, ScrollView, Alert, Image, SafeAreaView, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Checkbox from 'expo-checkbox';
import { Picker } from '@react-native-picker/picker';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';

export default function CadastroScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const isFocused = useIsFocused();

  // Captura se veio um produto para edição por parâmetro de rota
  const produtoParaEditar = route.params?.produto;

  // Estados dos campos do formulário
  const [nome, setNome] = useState('');
  const [quantidade, setQuantidade] = useState('1');
  const [origem, setOrigem] = useState('');
  const [investido, setInvestido] = useState('');
  const [venda, setVenda] = useState('');
  const [imagem, setImagem] = useState(null);
  const [localVenda, setLocalVenda] = useState('Mercado Livre');
  const [custoAnuncio, setCustoAnuncio] = useState('0');
  const [custoFrete, setCustoFrete] = useState('0');
  const [custoReparo, setCustoReparo] = useState('0');
  const [aCaminho, setACaminho] = useState(false);

  // Estados de controle operacionais
  const [listaFornecedores, setListaFornecedores] = useState([]);
  const [salvando, setSalvando] = useState(false);

  // Carrega a lista de fornecedores cadastrados pelo usuário no Supabase
  const carregarFornecedores = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('fornecedores')
        .select('nome')
        .eq('user_id', user.id)
        .order('nome', { ascending: true });

      if (error) throw error;

      setListaFornecedores(data || []);

      // Se for um novo cadastro e existirem fornecedores, define o primeiro como padrão
      if (!produtoParaEditar && data && data.length > 0 && !origem) {
        setOrigem(data[0].nome);
      }
    } catch (error) {
      console.error("Erro ao buscar fornecedores do Supabase:", error.message);
    }
  };

  // Dispara a atualização dos fornecedores sempre que a tela ganha foco
  useEffect(() => {
    if (isFocused) carregarFornecedores();
  }, [isFocused]);

  // Se houver um objeto de produto passado por parâmetro, preenche os campos (Modo Edição)
  useEffect(() => {
    if (produtoParaEditar) {
      setNome(produtoParaEditar.nome || '');
      setQuantidade(produtoParaEditar.quantidade?.toString() || '0');
      setOrigem(produtoParaEditar.origem_fornecedor || '');
      setInvestido(produtoParaEditar.valor_investido?.toString() || '0');
      setVenda(produtoParaEditar.valor_venda?.toString() || '0');
      setImagem(produtoParaEditar.imagem || null);
      setLocalVenda(produtoParaEditar.local_venda || 'Mercado Livre');
      setCustoAnuncio(produtoParaEditar.custo_anuncio?.toString() || '0');
      setCustoFrete(produtoParaEditar.custo_frete?.toString() || '0');
      setCustoReparo(produtoParaEditar.custo_reparo?.toString() || '0');
      setACaminho(produtoParaEditar.a_caminho === 1);
    }
  }, [produtoParaEditar]);

  // Abre o gerenciador de mídia do smartphone para escolher a imagem do produto
  const selecionarImagem = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled) setImagem(result.assets[0].uri);
  };

  // Envia a foto local e grava/atualiza o registro no banco PostgreSQL do Supabase
  const salvarProduto = async () => {
    if (!nome || !investido || !venda) {
      Alert.alert("Campos Obrigatórios", "Por favor, preencha o Nome, Custo Unitário e Preço de Venda.");
      return;
    }

    try {
      setSalvando(true);

      // 1. Captura o usuário logado
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        console.error("Erro de Autenticação no Supabase:", authError);
        Alert.alert("Sessão Expirada", "Usuário não identificado. Por favor, saia do app e faça o login novamente.");
        setSalvando(false);
        return;
      }

      const user = authData.user;
      let urlImagemFinal = imagem;

      // ... (Mantenha o bloco de upload da imagem igual) ...

      // 2. Monta o objeto (Adicione este console.log para ver o ID no terminal)
      const dadosProduto = {
        user_id: user.id, // <--- ESTE ID PRECISA SER VÁLIDO
        nome,
        quantidade: parseInt(quantidade) || 0,
        status_envio: aCaminho ? "A Caminho" : "Em Estoque",
        origem_fornecedor: origem || "Estoque Próprio",
        valor_investido: parseFloat(investido) || 0,
        valor_venda: parseFloat(venda) || 0,
        imagem: urlImagemFinal || "",
        local_venda: localVenda || "Mercado Livre",
        custo_anuncio: parseFloat(custoAnuncio) || 0,
        custo_frete: parseFloat(custoFrete) || 0,
        custo_reparo: parseFloat(custoReparo) || 0,
        a_caminho: aCaminho ? 1 : 0
      };

      //console.log("DADOS ENVIADOS AO SUPABASE:", JSON.stringify(dadosProduto, null, 2));

      if (produtoParaEditar) {
        const { error } = await supabase.from('produtos').update(dadosProduto).eq('id', produtoParaEditar.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('produtos').insert([dadosProduto]);
        if (error) throw error;
      }

      Alert.alert("Sucesso", "Produto cadastrado!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      console.error("Erro completo capturado:", e);
      Alert.alert("Falha Operacional", e.message || "Erro desconhecido.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

        {/* Caixa de Seleção de Foto */}
        <TouchableOpacity style={styles.imagePicker} onPress={selecionarImagem}>
          {imagem ? (
            <Image source={{ uri: imagem }} style={styles.imgPreview} />
          ) : (
            <Text style={styles.imagePickerText}>📷 Adicionar Foto do Produto</Text>
          )}
        </TouchableOpacity>

        {/* Informações Básicas */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nome do Produto</Text>
          <TextInput style={styles.inputField} placeholder="Ex: iPhone 14 Pro Max 256GB" value={nome} onChangeText={setNome} />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Qtd em Estoque</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" value={quantidade} onChangeText={setQuantidade} />
          </View>

          <View style={styles.checkboxContainer}>
            <Checkbox value={aCaminho} onValueChange={setACaminho} color={aCaminho ? '#2e6330' : undefined} />
            <Text style={styles.checkboxText}>A caminho?</Text>
          </View>
        </View>

        {/* Fornecedor Relacional */}
        <View style={styles.inputGroup}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={[styles.inputLabel, { marginBottom: 0 }]}>Origem / Fornecedor</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Home', { screen: 'FornecedoresTab' })}>
  <Text style={styles.btnLinkText}>+ Adicionar Novo</Text>
</TouchableOpacity>
          </View>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={origem} onValueChange={(item) => setOrigem(item)}>
              {listaFornecedores.map((forn, idx) => (
                <Picker.Item key={idx} label={forn.nome} value={forn.nome} />
              ))}
              {listaFornecedores.length === 0 && (
                <Picker.Item label="Nenhum fornecedor ativo" value="" />
              )}
            </Picker>
          </View>
        </View>

        {/* Marketplace / Canal de Destino */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Canal de Venda Principal</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={localVenda} onValueChange={(item) => setLocalVenda(item)}>
              <Picker.Item label="Mercado Livre" value="Mercado Livre" />
              <Picker.Item label="Shopee" value="Shopee" />
              <Picker.Item label="Loja Física / Particular" value="Loja Física" />
              <Picker.Item label="Instagram Direct" value="Instagram Direct" />
            </Picker>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Custos e Margem de Lucro</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Valor de Custo Unitário (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={investido} onChangeText={setInvestido} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Preço de Venda Unitário (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={venda} onChangeText={setVenda} />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Comissão Canal (R$)</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={custoAnuncio} onChangeText={setCustoAnuncio} />
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 12, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Custo Frete (R$)</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={custoFrete} onChangeText={setCustoFrete} />
          </View>
        </View>

        <View style={[styles.inputGroup, { marginTop: 15 }]}>
          <Text style={styles.inputLabel}>Custos de Manutenção / Reparos (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" value={custoReparo} onChangeText={setCustoReparo} />
        </View>

        {/* Botão de Envio de Dados */}
        <TouchableOpacity style={styles.btnSalvar} onPress={salvarProduto} disabled={salvando}>
          {salvando ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.btnText}>{produtoParaEditar ? 'Salvar Alterações' : 'Cadastrar Produto'}</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { padding: 20, paddingBottom: 60 },
  imagePicker: { height: 160, backgroundColor: '#f8f9fa', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 25, borderWidth: 1, borderColor: '#ccc', borderStyle: 'dashed' },
  imagePickerText: { color: '#666', fontWeight: '500' },
  imgPreview: { width: '100%', height: '100%' },
  inputGroup: { marginBottom: 18 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  inputField: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111' },
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 18 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginLeft: 20, height: 44, justifyContent: 'center' },
  checkboxText: { marginLeft: 8, fontWeight: '500', color: '#333' },
  pickerContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden' },
  btnLinkText: { color: '#0056b3', fontSize: 12, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 15, marginBottom: 15, color: '#2e6330', borderBottomWidth: 1, borderColor: '#e2f0d9', paddingBottom: 5 },
  btnSalvar: { backgroundColor: '#2e6330', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 25, elevation: 1, height: 52, justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});