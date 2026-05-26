import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { database } from '../services/database';
import { formatarMoeda } from '../utils/utils';

export default function VendasListagemScreen({ navigation }) {
  const [vendas, setVendas] = useState([]);
  const isFocused = useIsFocused();

  const carregarVendas = () => {
    try {
      // Busca as vendas trazendo os dados necessários do produto para o PDF e cálculo
      const result = database.getAllSync(`
        SELECT v.*, p.nome as nome_produto, p.imagem, p.valor_investido, p.custo_anuncio, p.custo_frete, p.custo_reparo, p.quantidade as qtd_atual
        FROM vendas v 
        JOIN produtos p ON v.id_produto = p.id
        ORDER BY v.id DESC
      `);
      setVendas(result);
    } catch (error) {
      console.error("Erro ao carregar vendas:", error);
    }
  };

  useEffect(() => { if (isFocused) carregarVendas(); }, [isFocused]);

  // 1. ALTERAR STATUS PARA RECEBIDO DIRETO NO CARD
  const confirmarRecebimento = (idVenda) => {
    try {
      database.runSync(
        "UPDATE vendas SET status_pagamento = 'Recebido' WHERE id = ?",
        [idVenda]
      );
      carregarVendas();
    } catch (error) {
      Alert.alert("Erro", "Não foi possível alterar o status.");
    }
  };

  // 2. EXCLUIR VENDA COM OPÇÃO DE REESTORNO DE ESTOQUE
  const excluirVenda = (venda) => {
    Alert.alert(
      "Excluir Venda",
      `Deseja remover a venda do produto "${venda.nome_produto}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sim, e devolver ao estoque (+1 UN)",
          onPress: () => {
            try {
              const novaQtd = (venda.qtd_atual || 0) + 1;
              database.runSync("UPDATE produtos SET quantidade = ? WHERE id = ?", [novaQtd, venda.id_produto]);
              database.runSync("DELETE FROM vendas WHERE id = ?", [venda.id]);
              carregarVendas();
            } catch (e) {
              Alert.alert("Erro", "Erro ao estornar estoque.");
            }
          }
        },
        {
          text: "Apenas Excluir",
          style: "destructive",
          onPress: () => {
            try {
              database.runSync("DELETE FROM vendas WHERE id = ?", [venda.id]);
              carregarVendas();
            } catch (e) {
              Alert.alert("Erro", "Erro ao deletar venda.");
            }
          }
        }
      ]
    );
  };

  // 3. GERAR COMPROVANTE PDF DIRETO DO CARD
  const gerarComprovantePDF = async (item) => {
    const htmlContent = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica', sans-serif; padding: 30px; color: #333; }
            .header { text-align: center; border-bottom: 2px solid #2e6330; padding-bottom: 15px; }
            .title { color: #2e6330; font-size: 24px; margin: 0; font-weight: bold; }
            .infos { margin-top: 30px; line-height: 1.8; font-size: 14px; }
            .box { background: #f4f5f7; padding: 15px; border-radius: 8px; margin-top: 15px; border-left: 4px solid #2e6330; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #777; border-top: 1px solid #ddd; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">GiroPro — COMPROVANTE DE VENDA</h1>
            <p>Data da Venda: ${item.data_venda}</p>
          </div>
          <div class="infos">
            <p><strong>Produto Comercializado:</strong> ${item.nome_produto}</p>
            <p><strong>Plataforma de Destino:</strong> ${item.plataforma}</p>
            <p><strong>Meio de Recebimento:</strong> ${item.conta_recebimento}</p>
            <p><strong>Situação do Pagamento:</strong> ${item.status_pagamento === 'Pagamento Pendente' ? 'PENDENTE' : 'QUITADO / RECEBIDO'}</p>
            
            <div class="box">
              <h3 style="margin:0; color:#2e6330;">VALOR TOTAL DO ITEM: ${formatarMoeda(parseFloat(item.valor_venda_real))}</h3>
            </div>

            ${item.termo_garantia ? `
              <div style="margin-top: 25px; background: #fff8eb; padding: 10px; border: 1px solid #ffe8c3; border-radius: 6px;">
                <strong>Observações / Termos de Garantia:</strong>
                <p style="font-style: italic; color: #555; margin-top: 5px;">${item.termo_garantia}</p>
              </div>
            ` : ''}
          </div>
          <div class="footer">
            <p>Obrigado pela preferência! — Documento gerado eletronicamente via giroApp</p>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { MIMEType: 'application/pdf', dialogTitle: 'Compartilhar Comprovante' });
    } catch (error) {
      Alert.alert("Erro", "Não foi possível gerar ou exportar o arquivo PDF.");
    }
  };

  const renderCardVenda = ({ item }) => {
    const custosExtras = (item.custo_anuncio || 0) + (item.custo_frete || 0) + (item.custo_reparo || 0);
    const custoTotal = item.valor_investido + custosExtras;
    const lucroRealizado = item.valor_venda_real - custoTotal;
    const isPendente = item.status_pagamento === 'Pagamento Pendente';

    return (
      <View style={styles.card}>
        {/* Cabeçalho e Conteúdo Informativo */}
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            {item.imagem ? (
              <Image source={{ uri: item.imagem }} style={styles.productImg} />
            ) : (
              <View style={[styles.productImg, { backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ fontSize: 9, color: '#777', fontWeight: 'bold' }}>S/ FOTO</Text>
              </View>
            )}

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.productName}>{item.nome_produto}</Text>
              <Text style={styles.badgePlataforma}>{item.plataforma}</Text>
              <Text style={styles.txtConta}>{item.conta_recebimento}</Text>
            </View>

            <View style={[styles.statusBadge, isPendente ? styles.badgePendente : styles.badgeRecebido]}>
              <Text style={[styles.statusText, isPendente ? styles.txtPendente : styles.txtRecebido]}>
                {isPendente ? '🕒 PENDENTE' : '✓ RECEBIDO'}
              </Text>
            </View>
          </View>

          <View style={styles.valoresRow}>
            <View>
              <Text style={styles.labelSub}>Custo Total</Text>
              <Text style={styles.valSub}>{formatarMoeda(custoTotal)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.labelSub}>Valor Vendido</Text>
              <Text style={styles.valSub}>{formatarMoeda(item.valor_venda_real)}</Text>
            </View>
          </View>

          <View style={styles.lucroContainer}>
            <View>
              <Text style={styles.labelLucro}>LUCRO REALIZADO</Text>
              <Text style={styles.valLucro}>+ {formatarMoeda(lucroRealizado)}</Text>
            </View>
            <Text style={styles.txtData}>{item.data_venda}</Text>
          </View>
        </View>

        {/* 🛠️ NOVA BARRA DE AÇÕES INFERIORES NO CARD */}
        <View style={styles.cardActionsRow}>
          {isPendente ? (
            <TouchableOpacity style={[styles.actionBtn, styles.btnConfirmar]} onPress={() => confirmarRecebimento(item.id)}>
              <Text style={styles.btnActionText}>✓ Recebi</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.actionBtn, { backgroundColor: '#fafafa', borderColor: '#eee' }]}>
              <Text style={{ color: '#aaa', fontSize: 12, fontWeight: 'bold' }}>Pago</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.actionBtn, styles.btnRecibo]} onPress={() => gerarComprovantePDF(item)}>
            <Text style={styles.btnActionTextPDF}>📄 Recibo</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, styles.btnDeletar]} onPress={() => excluirVenda(item)}>
            <Text style={styles.btnActionTextDelete}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f4f5f7' }}>
      <FlatList
        data={vendas}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderCardVenda}
        contentContainerStyle={{ padding: 15, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 15, elevation: 2, overflow: 'hidden' },
  cardBody: { padding: 15 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  productImg: { width: 55, height: 55, borderRadius: 8 },
  productName: { fontSize: 14, fontWeight: 'bold', color: '#111' },
  badgePlataforma: { fontSize: 11, color: '#666', backgroundColor: '#f0f0f0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', marginTop: 4 },
  txtConta: { fontSize: 11, color: '#0056b3', backgroundColor: '#e6f0fa', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, marginTop: 5, alignSelf: 'flex-start' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgePendente: { backgroundColor: '#fdf5e6' },
  badgeRecebido: { backgroundColor: '#eafaf1' },
  statusText: { fontSize: 10, fontWeight: 'bold' },
  txtPendente: { color: '#b27a23' },
  txtRecebido: { color: '#2e7d32' },
  valoresRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, borderBottomWidth: 1, borderColor: '#f0f0f0', paddingBottom: 10 },
  labelSub: { fontSize: 11, color: '#888' },
  valSub: { fontSize: 13, fontWeight: 'bold', color: '#333' },
  lucroContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  labelLucro: { fontSize: 10, color: '#666', fontWeight: 'bold' },
  valLucro: { fontSize: 15, fontWeight: 'bold', color: '#2e7d32', marginTop: 2 },
  txtData: { fontSize: 12, color: '#777', fontWeight: '500' },

  // Estilização da Linha de Botões Operacionais
  cardActionsRow: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#f0f0f0', backgroundColor: '#fdfdfd' },
  actionBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderColor: '#f0f0f0' },
  btnConfirmar: { backgroundColor: '#eafaf1' },
  btnRecibo: { backgroundColor: '#fff' },
  btnDeletar: { flex: 0.4, backgroundColor: '#fff', borderRightWidth: 0 }, // Botão menor apenas para a lixeira
  
  // Textos dos Botões
  btnActionText: { color: '#2e7d32', fontSize: 13, fontWeight: 'bold' },
  btnActionTextPDF: { color: '#2e6330', fontSize: 13, fontWeight: 'bold' },
  btnActionTextDelete: { fontSize: 14 }
});