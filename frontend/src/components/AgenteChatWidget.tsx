import { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Loader2, 
  CheckCircle,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { useAgenteChat, type ChatMessage } from '../hooks/useAgenteChat';
import './AgenteChatWidget.css';

interface AgenteChatWidgetProps {
  usuarioId: number;
  usuarioNome: string;
}

function ChatMessageComponent({ mensagem }: { mensagem: ChatMessage }) {
  const isUser = mensagem.role === 'user';
  
  return (
    <div className={`chat-message ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-bubble">
        <div className="message-content">
          {mensagem.content}
        </div>
        {mensagem.acaoPendente && (
          <button
            className="confirm-button"
            onClick={() => window.dispatchEvent(new CustomEvent('agente-confirmar', { 
              detail: { token: mensagem.acaoPendente!.token, mensagemId: mensagem.id, resumo: mensagem.acaoPendente!.resumo } 
            }))}
          >
            <CheckCircle size={16} /> Confirmar: {mensagem.acaoPendente.resumo}
          </button>
        )}
        {mensagem.urlPagamento && (
          <a 
            href={mensagem.urlPagamento} 
            target="_blank" 
            rel="noopener noreferrer"
            className="payment-button"
          >
            <CheckCircle size={16} /> Pagar no Stripe
          </a>
        )}
      </div>
      <span className="message-time">{mensagem.timestamp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
  );
}
function ChatInput({ 
  onSend, 
  disabled, 
  loading 
}: { 
  onSend: (texto: string) => void; 
  disabled: boolean;
  loading: boolean;
}) {
  const [texto, setTexto] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (texto.trim() && !disabled && !loading) {
        onSend(texto.trim());
        setTexto('');
      }
    }
  };

  return (
    <div className="chat-input-container">
      <textarea
        ref={textareaRef}
        value={texto}
        onChange={e => setTexto(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled || loading}
        placeholder="Digite sua mensagem..."
        className="chat-input"
        rows={1}
        style={{ height: 'auto' }}
      />
      <button
        onClick={() => {
          if (texto.trim() && !disabled && !loading) {
            onSend(texto.trim());
            setTexto('');
          }
        }}
        disabled={!texto.trim() || disabled || loading}
        className="send-button"
        aria-label="Enviar mensagem"
      >
        {loading ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
      </button>
    </div>
  );
}

export function AgenteChatWidget({ usuarioId, usuarioNome }: AgenteChatWidgetProps) {
  const [aberto, setAberto] = useState(false);
  const [notificacoes, setNotificacoes] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { 
    mensagens, 
    carregando, 
    erro, 
    enviarMensagem, 
    confirmarAcao, 
    limparChat 
  } = useAgenteChat();

  // Scroll para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensagens]);

  // Conta mensagens não lidas quando fechado
  useEffect(() => {
    if (!aberto && mensagens.length > 0) {
      const ultimaLida = mensagens[mensagens.length - 1];
      if (ultimaLida.role === 'assistant') {
        setNotificacoes(prev => prev + 1);
      }
    } else if (aberto) {
      setNotificacoes(0);
    }
  }, [mensagens, aberto]);

  // Listener para confirmação de ação
  useEffect(() => {
    const handleConfirmar = (event: CustomEvent) => {
      const { token, mensagemId } = event.detail;
      confirmarAcao(token, mensagemId);
    };

    window.addEventListener('agente-confirmar', handleConfirmar as EventListener);
    return () => window.removeEventListener('agente-confirmar', handleConfirmar as EventListener);
  }, [confirmarAcao]);

  const toggleChat = () => {
    setAberto(!aberto);
    if (!aberto) {
      setNotificacoes(0);
      limparChat();
    }
  };

  if (!usuarioId) return null;

  return (
    <div className="agente-chat-widget">
      {/* Botão flutuante */}
      <button
        onClick={toggleChat}
        className={`chat-toggle-button ${aberto ? 'open' : ''}`}
        aria-label={aberto ? 'Fechar chat' : 'Abrir assistente virtual'}
      >
        {aberto ? <X size={24} /> : (
          <>
            <MessageSquare size={24} />
            <Sparkles size={14} className="sparkle" />
          </>
        )}
        {notificacoes > 0 && (
          <span className="notification-badge">{notificacoes > 9 ? '9+' : notificacoes}</span>
        )}
      </button>

      {/* Janela de chat */}
      {aberto && (
        <div className="chat-window">
          <div className="chat-header">
            <div className="header-info">
              <div className="avatar">A</div>
              <div>
                <h3>Assistente AgendaClin</h3>
                <span className="status">Online • IA</span>
              </div>
            </div>
            <button onClick={toggleChat} className="close-button" aria-label="Fechar">
              <X size={20} />
            </button>
          </div>

          <div className="chat-messages" role="log" aria-live="polite">
            {mensagens.length === 0 && (
              <div className="welcome-message">
                <Sparkles size={32} className="welcome-icon" />
                <p>Olá, {usuarioNome.split(' ')[0]}! 👋</p>
                <p className="welcome-hint">Como posso ajudar você hoje?</p>
                <div className="suggestions">
                  <button onClick={() => enviarMensagem('Quero ver horários livres para amanhã')}>
                    Ver horários livres
                  </button>
                  <button onClick={() => enviarMensagem('Quero agendar uma consulta')}>
                    Agendar consulta
                  </button>
                  <button onClick={() => enviarMensagem('Meus agendamentos')}>
                    Meus agendamentos
                  </button>
                </div>
              </div>
            )}
            
            {mensagens.map(mensagem => (
              <ChatMessageComponent key={mensagem.id} mensagem={mensagem} />
            ))}
            
            {carregando && (
              <div className="loading-indicator">
                <Loader2 size={20} className="spin" />
                <span>Digitando...</span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {erro && (
            <div className="chat-error">
              <AlertCircle size={16} /> {erro}
            </div>
          )}

          <ChatInput 
            onSend={enviarMensagem} 
            disabled={!usuarioId}
            loading={carregando}
          />
        </div>
      )}
    </div>
  );
}