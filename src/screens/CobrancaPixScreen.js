import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, SafeAreaView, ActivityIndicator } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function CobrancaPixScreen() {
  const [chavePix, setChavePix] = useState('');
  const [beneficiario, setBeneficiario] = useState('');
  const [cidade, setCidade] = useState('');
  const [valor, setValor] = useState('');
  const [payloadString, setPayloadString] = useState('');
  const [gerandoPdf, setGerandoPdf] = useState(false);

  // Auxiliar para formatar os blocos EMV (ID + Tamanho + Conteúdo)
  const formatarBloco = (id, valorBloco) => {
    const tamanho = String(valorBloco.length).padStart(2, '0');
    return `${id}${tamanho}${valorBloco}`;
  };

  // Algoritmo CRC16 para o Checksum do Banco Central
  const calcularCRC16 = (str) => {
    let crc = 0xFFFF;
    for (let c = 0; c < str.length; c++) {
      crc ^= str.charCodeAt(c) << 8;
      for (let i = 0; i < 8; i++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
        } else {
          crc = (crc << 1) & 0xFFFF;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  };

  // Processa os inputs e monta a string padrão BR Code
  const gerarCopiaEColaDinamico = () => {
    if (!chavePix || !beneficiario || !cidade || !valor) {
      Alert.alert('Campos Pendentes', 'Por favor, preencha todos os dados da cobrança.');
      return;
    }

    let chaveLimpa = chavePix.trim();
    if (chaveLimpa.includes('@')) {
      chaveLimpa = chaveLimpa.toLowerCase();
    } else if (chaveLimpa.startsWith('+') || (chaveLimpa.length === 11 && !isNaN(chaveLimpa))) {
      chaveLimpa = chaveLimpa.replace(/\s+/g, '');
    } else if (chaveLimpa.length > 14) {
      chaveLimpa = chaveLimpa.replace(/\s+/g, '');
    } else {
      chaveLimpa = chaveLimpa.replace(/[^0-9]/g, '');
    }

    try {
      const valorFormatado = parseFloat(valor).toFixed(2);
      
      const gui = formatarBloco('00', 'br.gov.bcb.pix');
      const key = formatarBloco('01', chaveLimpa);
      const merchantAccountInfo = formatarBloco('26', `${gui}${key}`);

      const payloadFormat = formatarBloco('00', '01');
      const categoryCode = formatarBloco('52', '0000');
      const currency = formatarBloco('53', '986'); 
      const transactionAmount = formatarBloco('54', valorFormatado);
      const countryCode = formatarBloco('58', 'BR');
      
      const nomeBeneficiario = beneficiario.normalize("NFD").replace(/[\u0300-\u036f]/g, "").substring(0, 25);
      const cidadeBeneficiario = cidade.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().substring(0, 15);
      
      const merchantName = formatarBloco('59', nomeBeneficiario);
      const merchantCity = formatarBloco('60', cidadeBeneficiario);
      
      const txid = formatarBloco('05', '***');
      const additionalData = formatarBloco('62', txid);

      const payloadBase = `${payloadFormat}${merchantAccountInfo}${categoryCode}${currency}${transactionAmount}${countryCode}${merchantName}${merchantCity}${additionalData}6304`;
      const crc16Resultado = calcularCRC16(payloadBase);
      const brCodeCompleto = `${payloadBase.substring(0, payloadBase.length - 4)}6304${crc16Resultado}`;

      setPayloadString(brCodeCompleto);
    } catch (e) {
      Alert.alert('Erro', 'Verifique se o valor numérico foi preenchido de forma válida.');
    }
  };

  // =========================================================
  // NOVO: GERAR PDF COMPLETO COM QR CODE PARA COMPARTILHAR
  // =========================================================
  const enviarComprovanteDeCobrança = async () => {
    if (!payloadString) return;

    try {
      setGerandoPdf(true);
      const valorFmt = parseFloat(valor).toFixed(2);

      // Usamos a CDN do Davidshimjs (qrcode.js) injetada diretamente no motor do PDF
      const htmlTemplate = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
            <style>
              body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1f2937; padding: 35px; background-color: #ffffff; }
              .recibo-card { border: 2px solid #e5e7eb; padding: 25px; border-radius: 14px; max-width: 500px; margin: 0 auto; }
              .header { text-align: center; border-bottom: 2px solid #2e6330; padding-bottom: 15px; margin-bottom: 20px; }
              .logo { font-size: 24px; font-weight: bold; color: #2e6330; }
              .status { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #4b5563; font-weight: bold; margin-top: 5px; }
              .valor-destaque { font-size: 32px; font-weight: 800; color: #111827; text-align: center; margin: 20px 0; }
              .info-group { margin-bottom: 12px; font-size: 14px; line-height: 1.5; }
              .label { color: #6b7280; font-weight: 600; font-size: 12px; text-transform: uppercase; }
              .value { color: #111827; font-weight: 500; font-size: 15px; word-break: break-all; }
              .qr-box { display: flex; justify-content: center; align-items: center; margin: 25px 0; padding: 15px; background: #f9fafb; border-radius: 8px; }
              #qrcode img { display: block; margin: 0 auto; }
              .footer { text-align: center; font-size: 11px; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 15px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="recibo-card">
              <div class="header">
                <div class="logo">📦 GiroPro</div>
                <div class="status">Solicitação de Pagamento Pix</div>
              </div>

              <div class="label" style="text-align: center;">Valor Solicitado</div>
              <div class="valor-destaque">R$ ${valorFmt}</div>

              <div class="info-group">
                <div class="label">Beneficiário / Recebedor</div>
                <div class="value">${beneficiario}</div>
              </div>

              <div class="info-group">
                <div class="label">Chave Pix para Destino</div>
                <div class="value">${chavePix}</div>
              </div>

              <div class="info-group">
                <div class="label">Cidade</div>
                <div class="value">${cidade.toUpperCase()}</div>
              </div>

              <div class="label" style="text-align: center; margin-top: 20px;">Escaneie para Pagar</div>
              <div class="qr-box">
                <div id="qrcode"></div>
              </div>

              <div class="info-group" style="margin-top: 15px;">
                <div class="label">Código Copia e Cola</div>
                <div class="value" style="font-size: 11px; color: #4b5563; background: #f3f4f6; padding: 8px; border-radius: 6px;">${payloadString}</div>
              </div>

              <div class="footer">
                Cobrança emitida via app GiroPro. Prático, rápido e seguro.
              </div>
            </div>

            <script>
              // Executa a montagem do QR Code dentro do PDF nativo
              new QRCode(document.getElementById("qrcode"), {
                text: "${payloadString}",
                width: 160,
                height: 160,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.H
              });
            </script>
          </body>
        </html>
      `;

      // Cria o arquivo PDF físico na pasta temporária do dispositivo
      const { uri } = await Print.printToFileAsync({ html: htmlTemplate });

      // Dispara a planilha nativa do Android (WhatsApp, Gmail, etc.)
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Cobranca_Pix_${beneficiario.replace(/\s+/g, '_')}`,
          UTI: 'com.adobe.pdf'
        });
      } else {
        Alert.alert('Erro', 'O compartilhamento não está disponível neste aparelho.');
      }
    } catch (err) {
      Alert.alert('Erro ao exportar PDF', err.message);
    } finally {
      setGerandoPdf(false);
    }
  };

  const copiarChaveAoClique = async () => {
    await Clipboard.setStringAsync(payloadString);
    Alert.alert('Sucesso', 'Código Copia e Cola enviado para a área de transferência.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Text style={styles.titulo}>Gerador de Cobrança Pix</Text>
        
        <TextInput style={styles.input} placeholder="Chave Pix (CPF, CNPJ, E-mail, Celular ou Aleatória)" placeholderTextColor="#888888" value={chavePix} onChangeText={setChavePix} autoCapitalize="none" autoCorrect={false} />
        <TextInput style={styles.input} placeholder="Nome do Beneficiário" placeholderTextColor="#888888" value={beneficiario} onChangeText={setBeneficiario} />
        <TextInput style={styles.input} placeholder="Cidade do Recebedor (Ex: RECIFE)" placeholderTextColor="#888888" value={cidade} onChangeText={setCidade} />
        <TextInput style={styles.input} placeholder="Valor da Cobrança (R$)" placeholderTextColor="#888888" keyboardType="numeric" value={valor} onChangeText={setValor} />

        <TouchableOpacity style={styles.btnGerar} onPress={gerarCopiaEColaDinamico} activeOpacity={0.8}>
          <Text style={styles.btnText}>⚡ Gerar QR Code na Tela</Text>
        </TouchableOpacity>

        {payloadString !== '' && (
          <View style={styles.qrArea}>
            <Text style={styles.qrInfo}>Cobrança Pronta no App:</Text>
            
            <View style={styles.boxQr}>
              <QRCode value={payloadString} size={170} backgroundColor="#fff" color="#000" />
            </View>

            <View style={styles.rowAcoesAcopladas}>
              {/* Ação 1: Copiar String Básica */}
              <TouchableOpacity style={[styles.btnAcaoCard, styles.btnAcaoCopiar]} onPress={copiarChaveAoClique} activeOpacity={0.7}>
                <Text style={styles.btnAcaoCardTexto}>📋 Copiar Código</Text>
              </TouchableOpacity>

              {/* Ação 2: Gerar Comprovante PDF Completo com Imagem */}
              <TouchableOpacity style={[styles.btnAcaoCard, styles.btnAcaoCompartilhar]} onPress={enviarComprovanteDeCobrança} disabled={gerandoPdf} activeOpacity={0.7}>
                {gerandoPdf ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={[styles.btnAcaoCardTexto, { color: '#fff' }]}>📄 Enviar p/ Whats</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f4f5f7' },
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  titulo: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginBottom: 20, letterSpacing: -0.5 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, marginBottom: 14, fontSize: 16, color: '#1f2937' },
  btnGerar: { backgroundColor: '#2e6330', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8, elevation: 1 },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  
  qrArea: { alignItems: 'center', marginTop: 25, backgroundColor: '#fff', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  qrInfo: { fontSize: 14, color: '#4b5563', fontWeight: '600', marginBottom: 15 },
  boxQr: { padding: 10, backgroundColor: '#fff', borderRadius: 8, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
  
  // Grade de botões lado a lado pós-geração
  rowAcoesAcopladas: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 20 },
  btnAcaoCard: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, height: 46 },
  btnAcaoCopiar: { backgroundColor: '#eef3fe', borderColor: '#3b82f6' },
  btnAcaoCompartilhar: { backgroundColor: '#2e6330', borderColor: '#2e6330' },
  btnAcaoCardTexto: { fontSize: 13, fontWeight: 'bold', color: '#1d4ed8' }
});