import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, View, TouchableOpacity, ScrollView, Alert, Image, SafeAreaView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Checkbox from 'expo-checkbox';
import { Picker } from '@react-native-picker/picker';
import { useIsFocused } from '@react-navigation/native';
import { database } from '../services/database';

export default function CadastroScreen({ navigation, route }) {
  const produtoParaEditar = route.params?.produto;
  const isFocused = useIsFocused();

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
  
  // Lista de fornecedores do banco
  const [listaFornecedores, setListaFornecedores] = useState([]);

  // Carrega fornecedores dinamicamente do banco de dados
  const carregarFornecedores = () => {
    try {
      const fornecedoresDoBanco = database.getAllSync('SELECT nome FROM fornecedores ORDER BY nome ASC');
      setListaFornecedores(fornecedoresDoBanco);
      
      // Define o primeiro como padrão se for um novo cadastro
      if (!produtoParaEditar && fornecedoresDoBanco.length > 0 && !origem) {
        setOrigem(fornecedoresDoBanco[0].nome);
      }
    } catch (error) {
      console.error("Erro ao buscar fornecedores:", error);
    }
  };

  // Atualiza a lista sempre que a tela ganha foco
  useEffect(() => {
    if (isFocused) carregarFornecedores();
  }, [isFocused]);

  // Monitora se veio algum produto da listagem para ativar o modo de Edição
  useEffect(() => {
    if (produtoParaEditar) {
      setNome(produtoParaEditar.nome);
      setQuantidade(produtoParaEditar.quantidade?.toString() || '0');
      setOrigem(produtoParaEditar.origem_fornecedor || '');
      setInvestido(produtoParaEditar.valor_investido?.toString() || '0');
      setVenda(produtoParaEditar.valor_venda?.toString() || '0');
      setImagem(produtoParaEditar.imagem);
      setLocalVenda(produtoParaEditar.local_venda || 'Mercado Livre');
      setCustoAnuncio(produtoParaEditar.custo_anuncio?.toString() || '0');
      setCustoFrete(produtoParaEditar.custo_frete?.toString() || '0');
      setCustoReparo(produtoParaEditar.custo_reparo?.toString() || '0');
      setACaminho(produtoParaEditar.a_caminho === 1);
    }
  }, [produtoParaEditar]);

  const selecionarImagem = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) setImagem(result.assets[0].uri);
  };

  const salvar = () => {
    if (!nome || !investido || !venda) {
      Alert.alert("Campos obrigatórios", "Por favor, preencha o Nome, Valor Investido e Preço de Venda.");
      return;
    }

    const params = [
      nome, 
      parseInt(quantidade) || 0, 
      aCaminho ? "A Caminho" : "Em Estoque", 
      origem, 
      parseFloat(investido) || 0, 
      parseFloat(venda) || 0, 
      imagem, 
      localVenda, 
      parseFloat(custoAnuncio) || 0, 
      parseFloat(custoFrete) || 0, 
      parseFloat(custoReparo) || 0, 
      aCaminho ? 1 : 0
    ];

    try {
      if (produtoParaEditar) {
        database.runSync(
          `UPDATE produtos SET nome=?, quantidade=?, status_envio=?, origem_fornecedor=?, 
           valor_investido=?, valor_venda=?, imagem=?, local_venda=?, custo_anuncio=?, 
           custo_frete=?, custo_reparo=?, a_caminho=? WHERE id = ?`,
          [...params, produtoParaEditar.id]
        );
      } else {
        database.runSync(
          `INSERT INTO produtos (nome, quantidade, status_envio, origem_fornecedor, valor_investido, 
           valor_venda, imagem, local_venda, custo_anuncio, custo_frete, custo_reparo, a_caminho) 
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
          params
        );
      }
      navigation.goBack();
    } catch (e) {
      console.error(e);
      Alert.alert("Erro", "Não foi possível salvar o produto.");
    }
  };

  const deletar = () => {
    Alert.alert("Excluir Produto", "Tem certeza que deseja apagar permanentemente?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => {
        database.runSync('DELETE FROM produtos WHERE id = ?', [produtoParaEditar.id]);
        navigation.goBack();
      }}
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Seletor de Foto */}
        <TouchableOpacity style={styles.imagePicker} onPress={selecionarImagem}>
          {imagem ? (
            <Image source={{ uri: imagem }} style={styles.imgPreview} />
          ) : (
            <Text style={styles.imagePickerText}>📷 Adicionar Foto do Produto</Text>
          )}
        </TouchableOpacity>

        {/* Nome do Produto */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Nome do Produto</Text>
          <TextInput style={styles.inputField} placeholder="Ex: iPhone 13 128GB Branco" placeholderTextColor="#a0a0a0" value={nome} onChangeText={setNome} />
        </View>
        
        {/* Quantidade e Checkbox A Caminho */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Qtd em Estoque</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" placeholder="1" placeholderTextColor="#a0a0a0" value={quantidade} onChangeText={setQuantidade} />
          </View>
          
          <View style={styles.checkboxContainer}>
            <Checkbox value={aCaminho} onValueChange={setACaminho} color={aCaminho ? '#2e6330' : undefined} />
            <Text style={styles.checkboxText}>A caminho?</Text>
          </View>
        </View>

        {/* RÓTULO ALTERADO: Origem / Fornecedor Dinâmico */}
        <View style={styles.inputGroup}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={[styles.inputLabel, { marginBottom: 0 }]}>Origem / Fornecedor</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Fornecedores')}>
              <Text style={styles.btnGerenciarText}>+ Adicionar Novo</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={origem} onValueChange={(item) => setOrigem(item)}>
              {listaFornecedores.map((forn, idx) => (
                <Picker.Item key={idx} label={forn.nome} value={forn.nome} />
              ))}
            </Picker>
          </View>
        </View>

        {/* Canal de Venda Principal */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Canal de Venda Principal</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={localVenda} onValueChange={(item) => setLocalVenda(item)}>
              <Picker.Item label="Mercado Livre" value="Mercado Livre" />
              <Picker.Item label="Shopee" value="Shopee" />
              <Picker.Item label="Loja Física" value="Loja Física" />
              <Picker.Item label="Outros" value="Outros" />
            </Picker>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Custos e Precificação</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Valor de Custo Unitário (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#a0a0a0" value={investido} onChangeText={setInvestido} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Preço de Venda Unitário (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#a0a0a0" value={venda} onChangeText={setVenda} />
        </View>
        
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Tarifa Anúncio (R$)</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#a0a0a0" value={custoAnuncio} onChangeText={setCustoAnuncio} />
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 12, marginBottom: 0 }]}>
            <Text style={styles.inputLabel}>Custo Frete (R$)</Text>
            <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#a0a0a0" value={custoFrete} onChangeText={setCustoFrete} />
          </View>
        </View>

        <View style={[styles.inputGroup, { marginTop: 15 }]}>
          <Text style={styles.inputLabel}>Custos Extras / Reparo (R$)</Text>
          <TextInput style={styles.inputField} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#a0a0a0" value={custoReparo} onChangeText={setCustoReparo} />
        </View>

        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.btnSalvar} onPress={salvar}>
            <Text style={styles.btnText}>{produtoParaEditar ? 'Salvar Alterações' : 'Cadastrar Produto'}</Text>
          </TouchableOpacity>

          {produtoParaEditar && (
            <TouchableOpacity style={styles.btnExcluir} onPress={deletar}>
              <Text style={styles.btnTextExcluir}>Excluir Produto</Text>
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  scrollContainer: { padding: 20, paddingBottom: 60 },
  imagePicker: { height: 160, backgroundColor: '#f8f9fa', borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 25, overflow: 'hidden', borderWidth: 1, borderColor: '#ccc', borderStyle: 'dashed' },
  imagePickerText: { color: '#666', fontWeight: '500' },
  imgPreview: { width: '100%', height: '100%' },
  inputGroup: { marginBottom: 18 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  inputField: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111' },
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 18 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginLeft: 20, height: 44, justifyContent: 'center' },
  checkboxText: { marginLeft: 8, fontWeight: '500', color: '#333' },
  pickerContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden' },
  btnGerenciarText: { color: '#0056b3', fontSize: 12, fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 15, marginBottom: 15, color: '#2e6330', borderBottomWidth: 1, borderColor: '#e2f0d9', paddingBottom: 5 },
  buttonGroup: { marginTop: 25 },
  btnSalvar: { backgroundColor: '#2e6330', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 12, elevation: 1 },
  btnExcluir: { backgroundColor: '#fff', padding: 15, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#dc3545' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  btnTextExcluir: { color: '#dc3545', fontWeight: 'bold', fontSize: 16 }
});