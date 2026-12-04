import { useState, useCallback } from 'react';
import { useAuth } from './useAuth';
import { 
  enviarMensagemAgente, 
  confirmarAcaoAgente, 
  type AgenteMensagem, 
  type AgenteResponse,
  type ConfirmarAcaoResponse
} from '../services/agenteService';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  acaoPendente?: {
    token: string;
    resumo: string;
  };
  urlPagamento?: string;
}

export function useAgenteChat() {
  const { usuario } = useAuth();
  const [mensagens, setMensagens] = useState<ChatMessage[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const limparChat = useCallback(() => {
    setMensagens([]);
    setErro(null);
  }, []);

  const enviarMensagem = useCallback(async (texto: string) => {
    if (!usuario || !texto.trim()) return;

    const mensagemUsuario: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: texto.trim(),
      timestamp: new Date(),
    };

    setMensagens(prev => [...prev, mensagemUsuario]);
    setCarregando(true);
    setErro(null);

    try {
      // Converte para formato da API (apenas user/assistant, sem metadados internos)
      const historicoApi: AgenteMensagem[] = mensagens
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }));

      const response: AgenteResponse = await enviarMensagemAgente(texto.trim(), historicoApi);

      const mensagemAssistente: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.resposta.replace(/\*\*/g, ''),
        timestamp: new Date(),
        acaoPendente: response.acaoPendente,
      };

      setMensagens(prev => [...prev, mensagemAssistente]);
    } catch (err: any) {
      const msg = err?.response?.data?.erro || err?.message || 'Erro ao enviar mensagem';
      setErro(msg);
      
      const mensagemErro: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Desculpe, ocorreu um erro: ${msg}`.replace(/\*\*/g, ''),
        timestamp: new Date(),
      };
      setMensagens(prev => [...prev, mensagemErro]);
    } finally {
      setCarregando(false);
    }
  }, [usuario, mensagens]);

  const confirmarAcao = useCallback(async (token: string, mensagemId: string) => {
    setCarregando(true);
    setErro(null);

    try {
      const response: ConfirmarAcaoResponse = await confirmarAcaoAgente(token);

      if (response.success) {
        // Atualiza a mensagem que tinha a ação pendente
        setMensagens(prev => prev.map(msg => 
          msg.id === mensagemId 
            ? { ...msg, content: msg.content, acaoPendente: undefined, urlPagamento: response.urlPagamento }
            : msg
        ));
        
        // Adiciona mensagem de confirmação com botão de pagamento se houver URL
        let conteudoConfirmacao = 'Acao confirmada com sucesso!';
        if (response.urlPagamento) {
          conteudoConfirmacao += '\n\nRedirecionando para pagamento...';
        }
        
        const mensagemConfirmacao: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: conteudoConfirmacao,
          timestamp: new Date(),
          urlPagamento: response.urlPagamento,
        };
        setMensagens(prev => [...prev, mensagemConfirmacao]);

        // Se houver URL de pagamento, abre automaticamente em nova aba
        if (response.urlPagamento) {
          setTimeout(() => {
            window.open(response.urlPagamento!, '_blank', 'noopener,noreferrer');
          }, 500);
        }

        // Dispara evento para o painel de agendamentos recarregar (cancelamento/confirmação)
        window.dispatchEvent(new CustomEvent('agendamentos-atualizados'));
      } else {
        throw new Error(response.error || 'Erro ao confirmar ação');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.erro || err?.message || 'Erro ao confirmar ação';
      setErro(msg);
      
      const mensagemErro: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Erro ao confirmar: ${msg}`,
        timestamp: new Date(),
      };
      setMensagens(prev => [...prev, mensagemErro]);
    } finally {
      setCarregando(false);
    }
  }, []);

  return {
    mensagens,
    carregando,
    erro,
    enviarMensagem,
    confirmarAcao,
    limparChat,
  };
}