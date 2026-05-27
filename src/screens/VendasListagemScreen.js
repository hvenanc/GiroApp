import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { supabase } from '../services/supabaseConfig';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function VendasListagemScreen() {
  const isFocused = useIsFocused();
  const [vendas, setVendas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (isFocused) buscarHistoricoVendas();
  }, [isFocused]);

  const buscarHistoricoVendas = async () => {
    try {
      setCarregando(true);
      const { data: { user } } = await supabase.auth.getUser();
      const { data } = await supabase.from('vendas').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      setVendas(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setCarregando(false);
    }
  };

  const confirmarRecebimentoDireto = async (vendaId) => {
    try {
      const hoje = new Date();
      const dia = String(hoje.getDate()).padStart(2, '0');
      const mes = String(hoje.getMonth() + 1).padStart(2, '0');
      const ano = hoje.getFullYear();
      const dataHojeFormatada = `${dia}/${mes}/${ano}`;

      const { error } = await supabase
        .from('vendas')
        .update({ 
          recebido: true, 
          status_pagamento: 'Concluído',
          data_recebimento: dataHojeFormatada 
        })
        .eq('id', vendaId);

      if (error) throw error;

      Alert.alert('Sucesso', 'Venda conciliada e saldo adicionado à conta!');
      buscarHistoricoVendas();
    } catch (e) {
      Alert.alert('Erro ao atualizar', e.message);
    }
  };

  // =========================================================
  // NOVA FUNÇÃO: GERAR E COMPARTILHAR COMPROVANTE PDF
  // =========================================================
  const gerarComprovantePDF = async (venda) => {
    // Layout em HTML do Recibo (Estilo Minimalista e Profissional)
    const htmlContent = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; padding: 30px; }
            .header { text-align: center; border-bottom: 2px solid #2e6330; padding-bottom: 15px; margin-bottom: 25px; }
            .logo { font-size: 26px; font-weight: bold; color: #2e6330; }
            .subtitle { font-size: 12px; color: #666; margin-top: 5px; text-transform: uppercase; letter-spacing: 1px; }
            .title-recibo { font-size: 18px; font-weight: bold; margin-top: 15px; color: #111; }
            .box-valores { background-color: #f4faf4; border: 1px solid #e2f0d9; padding: 15px; borderRadius: 8px; margin-top: 20px; }
            .row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; }
            .label { font-weight: 600; color: #555; }
            .value { color: #111; }
            .total { font-size: 18px; font-weight: bold; color: #2e6330; border-top: 1px dashed #ccc; padding-top: 10px; margin-top: 10px; }
            .footer { text-align: center; margin-top: 5px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">📦 GiroPro</div>
            <div class="subtitle">Comprovante de Venda Oficial</div>
            <div class="title-recibo">RECIBO DE PAGAMENTO</div>
          </div>
          
          <div class="row">
            <span class="label">Produto/Item:</span>
            <span class="value" style="font-weight: bold;">${venda.nome_produto}</span>
          </div>
          <div class="row">
            <span class="label">Data da Emissão:</span>
            <span class="value">${venda.data_venda}</span>
          </div>
          <div class="row">
            <span class="label">Canal de Origem:</span>
            <span class="value">${venda.plataforma}</span>
          </div>
          <div class="row">
            <span class="label">Meio de Recebimento:</span>
            <span class="value">${venda.conta_recebimento}</span>
          </div>
          <div class="row">
            <span class="label">Situação do Pagamento:</span>
            <span class="value" style="color: ${venda.recebido ? '#137333' : '#b06000'}; font-weight: bold;">
              ${venda.recebido ? 'CONCLUÍDO / PAGO' : 'AGUARDANDO LIQUIDAÇÃO'}
            </span>
          </div>

          <div class="box-valores">
            <div class="row total">
              <span>Valor Total</span>
              <span>R$ ${parseFloat(venda.valor_venda_real).toFixed(2)}</span>
            </div>
          </div>

          ${venda.termoGarantia ? `
            <div style="margin-top: 25px; font-size: 13px; color: #555; background: #fff; border: 1px solid #ddd; padding: 10px; border-radius: 6px;">
              <strong>Observações/Garantia:</strong><br/>${venda.termo_garantia}
            </div>
          ` : ''}

          <div class="footer">
            Obrigado pela preferência! Documento gerado automaticamente pelo sistema de gestão GiroPro.
          </div>
        </body>
      </html>
    `;

    try {
      // 1. Gera o arquivo PDF temporário no celular
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      
      // 2. Abre a planilha nativa para enviar via WhatsApp, E-mail ou salvar
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Comprovante_${venda.nome_produto.replace(/\s+/g, '_')}`,
          UTI: 'com.adobe.pdf'
        });
      } else {
        Alert.alert('Erro', 'O compartilhamento não está disponível no seu dispositivo.');
      }
    } catch (error) {
      Alert.alert('Erro ao gerar recibo', error.message);
    }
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
          data={vendas}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text style={styles.empty}>Nenhuma saída registrada no histórico.</Text>}
          renderItem={({ item }) => (
            <View style={[styles.vendaCard, item.recebido ? styles.bordaPago : styles.bordaPendente]}>
              
              {/* Linha Superior */}
              <View style={styles.cardRow}>
                <Text style={styles.nomeProd} numberOfLines={1}>📦 {item.nome_produto}</Text>
                <Text style={styles.tagData}>📅 {item.data_venda}</Text>
              </View>
              
              <Text style={styles.detalhes}>Canal: {item.plataforma}  |  Destino: {item.conta_recebimento}</Text>
              
              <View style={styles.divisor} />
              
              {/* Linha Inferior com Botão de Ação do Comprovante */}
              <View style={styles.cardRowFooter}>
                <Text style={styles.precoReal}>R$ {parseFloat(item.valor_venda_real).toFixed(2)}</Text>
                
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  {/* NOVO BOTÃO: Gerar Comprovante PDF */}
                  <TouchableOpacity style={styles.btnComprovante} onPress={() => gerarComprovantePDF(item)} activeOpacity={0.7}>
                    <Text style={styles.btnComprovanteTexto}>📄 Enviar Recibo</Text>
                  </TouchableOpacity>

                  <View style={[styles.statusBadge, item.recebido ? styles.badgePago : styles.badgePendente]}>
                    <Text style={[styles.statusBadgeText, item.recebido ? { color: '#137333' } : { color: '#b06000' }]}>
                      {item.recebido ? `✓ Pago` : '⏳ Pendente'}
                    </Text>
                  </View>
                </View>
              </View>

              {!item.recebido && (
                <TouchableOpacity 
                  style={styles.btnConciliarRapido} 
                  onPress={() => confirmarRecebimentoDireto(item.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.btnConciliarTexto}>💰 Confirmar Recebimento Dinheiro</Text>
                </TouchableOpacity>
              )}

            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1, paddingHorizontal: 15, paddingTop: 15 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f5f7' },
  empty: { textAlign: 'center', marginTop: 40, color: '#6b7280', fontSize: 15, fontWeight: '500' },
  vendaCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, borderLeftWidth: 5 },
  bordaPago: { borderLeftColor: '#2e6330' },
  bordaPendente: { borderLeftColor: '#ff9900' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardRowFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  nomeProd: { fontSize: 16, fontWeight: 'bold', color: '#1f2937', flex: 1, marginRight: 10 },
  tagData: { fontSize: 12, color: '#6b7280', fontWeight: '500' },
  detalhes: { fontSize: 13, color: '#4b5563', marginVertical: 6, fontWeight: '500' },
  divisor: { height: 1, backgroundColor: '#f3f4f6', width: '100%', marginTop: 4 },
  precoReal: { fontSize: 17, fontWeight: '800', color: '#111827' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  badgePago: { backgroundColor: '#e6f4ea' },
  badgePendente: { backgroundColor: '#fff3e0' },
  statusBadgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  btnConciliarRapido: { backgroundColor: '#f4faf4', borderWidth: 1, borderColor: '#2e6330', borderRadius: 8, padding: 10, alignItems: 'center', marginTop: 14, borderStyle: 'dashed' },
  btnConciliarTexto: { color: '#2e6330', fontSize: 13, fontWeight: 'bold' },

  // ESTILO DO NOVO BOTÃO DE COMPROVANTE
  btnComprovante: {
    backgroundColor: '#eef3fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center'
  },
  btnComprovanteTexto: {
    color: '#1d4ed8',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase'
  }
});